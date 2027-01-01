/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type UIEvent,
} from 'react';
import { RiFileCopyLine } from '@remixicon/react';
import { ButtonIcon, useBgConsumer } from '@backstage/ui';
import copyToClipboard from 'copy-to-clipboard';
import { type ListChildComponentProps, VariableSizeList } from 'react-window';
import { type AnsiLine, AnsiProcessor, getPlainText } from './AnsiProcessor';
import { LogLine } from './LogLine';
import { LogViewerControls } from './LogViewerControls';
import { getClassName } from './styles';
import type { LogViewerProps } from './types';
import { useElementSize } from './useElementSize';
import { useLogViewerSearch } from './useLogViewerSearch';
import { useLogViewerSelection } from './useLogViewerSelection';

const LINE_HEIGHT = 20;
// How close to the end the log has to be scrolled to follow new lines
const FOLLOW_DISTANCE = 2 * LINE_HEIGHT;
const MESSAGE_TIMEOUT_MS = 3000;

async function copyText(text: string) {
  // The clipboard API is missing when the page is served over plain HTTP
  if (window.navigator.clipboard) {
    await window.navigator.clipboard.writeText(text);
  } else if (!copyToClipboard(text)) {
    throw new Error('Could not copy to clipboard');
  }
}

function getDistanceToEnd(element: HTMLElement) {
  return element.scrollHeight - element.clientHeight - element.scrollTop;
}

type ScrollTarget = { index: number; align: 'center' | 'end' };

function scrollToTarget(
  list: VariableSizeList<LogRowData> | null,
  { index, align }: ScrollTarget,
) {
  // The target can be from before the log or the filter changed
  if (!list || index >= list.props.itemCount) {
    return;
  }
  if (align === 'end') {
    list.scrollToItem(index, align);
    return;
  }
  // The list has its own way to center a line, but it cuts off the first line
  // when the target is close to the top
  const { itemCount, itemSize } = list.props;
  const listHeight = Number(list.props.height);
  let top = 0;
  let total = 0;
  for (let i = 0; i < itemCount; i++) {
    if (i === index) {
      top = total;
    }
    total += itemSize(i);
  }
  const centered = top - (listHeight - itemSize(index)) / 2;
  if (centered > total - listHeight) {
    // The list does not limit the offset itself, and would render the wrong
    // lines. This also makes room for a horizontal scrollbar.
    list.scrollToItem(itemCount - 1, 'end');
  } else {
    list.scrollTo(Math.max(centered, 0));
  }
}

type LineClickEvent = {
  shiftKey: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  preventDefault: () => void;
};

type LogRowData = {
  lines: AnsiLine[];
  selection: ReturnType<typeof useLogViewerSelection>;
  searchText: string;
  resultLine: number | undefined;
  resultLineIndex: number | undefined;
  lineLinks: boolean;
  setRowHeight: ((lineNumber: number, size: number) => void) | undefined;
  onSelectLine: (lineNumber: number, event: LineClickEvent) => void;
  onCopySelection: (lineNumber: number) => void;
};

// Defined at module scope so that its identity is stable across renders.
// react-window renders this as a component, and a new component type on every
// render would remount every visible row and drop the browser's text selection.
function LogRow({ index, style, data }: ListChildComponentProps<LogRowData>) {
  const { selection, resultLine } = data;
  const line = data.lines[index];
  const { lineNumber } = line;
  const lineNumberProps = {
    className: getClassName('lineNumber'),
    onClick: (event: LineClickEvent) => data.onSelectLine(lineNumber, event),
  };

  return (
    <div
      style={style}
      className={getClassName('line')}
      data-selected={selection.isSelected(lineNumber)}
    >
      {selection.shouldShowCopyButton(lineNumber) && (
        <ButtonIcon
          size="small"
          variant="tertiary"
          className={getClassName('lineCopyButton')}
          aria-label="Copy selected lines"
          icon={<RiFileCopyLine size={14} />}
          onPress={() => data.onCopySelection(lineNumber)}
        />
      )}
      {data.lineLinks ? (
        <a
          {...lineNumberProps}
          target="_self"
          href={`#lines-${lineNumber}`}
          aria-current={selection.isSelected(lineNumber) ? 'true' : undefined}
        >
          {lineNumber}
        </a>
      ) : (
        <button
          {...lineNumberProps}
          type="button"
          aria-pressed={selection.isSelected(lineNumber)}
        >
          {lineNumber}
        </button>
      )}
      <LogLine
        line={line}
        searchText={data.searchText}
        highlightResultIndex={
          resultLine === lineNumber ? data.resultLineIndex : undefined
        }
        setRowHeight={data.setRowHeight}
      />
    </div>
  );
}

/**
 * Shows a log with line numbers, search, filtering and ANSI colors.
 *
 * @remarks
 *
 * Only the visible lines are rendered, so the viewer fills its container
 * instead of growing with the log. Place it in a container with a height.
 *
 * @public
 */
export const LogViewer = forwardRef<HTMLDivElement, LogViewerProps>(
  (props, ref) => {
    const { text, lineLinks = false, customActions, className, style } = props;
    const shouldWrap = props.textWrap === 'wrap';
    const { bg } = useBgConsumer();
    const [list, setList] = useState<VariableSizeList<LogRowData> | null>(null);
    const log = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const contentSize = useElementSize(content);
    const heights = useRef(new Map<number, number>());
    // Where the log was last scrolled to, until the user scrolls
    const scrollTarget = useRef<ScrollTarget>();
    // New lines are only followed when the log is scrolled to the end
    const isAtEnd = useRef(true);
    const lastScrollTop = useRef(0);
    // The position to go back to when the log is no longer filtered
    const unfiltered = useRef({ isAtEnd: true, scrollTop: 0 });
    // Where the viewer itself last scrolled to
    const requestedScrollTop = useRef(0);
    // The line from the address, until the user scrolls
    const linkedLine = useRef<number>();
    const [message, setMessage] = useState<{ id: number; text: string }>();
    const showMessage = (messageText: string) =>
      setMessage(previous => ({
        id: (previous?.id ?? 0) + 1,
        text: messageText,
      }));

    // The processor keeps state that makes appending to the text fast
    const processor = useMemo(() => new AnsiProcessor(), []);
    const lines = processor.process(text);

    const search = useLogViewerSearch(lines);
    const selection = useLogViewerSelection(lines);
    const visibleLines = search.lines;
    const { resultLine, searchText, stepCount } = search;
    const { logCount } = processor;
    const isFiltered = visibleLines !== lines;
    const previous = useRef({
      text,
      logCount,
      searchText,
      stepCount,
      isFiltered,
    });

    useEffect(() => {
      // The list remembers the height at each index, which changes with the
      // filter and with wrapping
      list?.resetAfterIndex(0);
      const isNewLog = previous.current.logCount !== logCount;
      // New lines don't bring back a search result that the user scrolled from
      const shouldShowResult =
        isNewLog ||
        previous.current.text === text ||
        previous.current.searchText !== searchText ||
        previous.current.stepCount !== stepCount ||
        scrollTarget.current?.align === 'center';
      const wasFiltered = previous.current.isFiltered;
      previous.current = { text, logCount, searchText, stepCount, isFiltered };
      if (isFiltered && !wasFiltered) {
        unfiltered.current = {
          isAtEnd: isAtEnd.current,
          scrollTop: lastScrollTop.current,
        };
      }
      if (isNewLog) {
        isAtEnd.current = true;
        unfiltered.current.isAtEnd = true;
      }
      const shouldRestore = wasFiltered && !isFiltered;
      if (shouldRestore) {
        isAtEnd.current = unfiltered.current.isAtEnd;
      }
      const targetLine =
        (shouldShowResult ? resultLine : undefined) ?? linkedLine.current;
      const targetIndex =
        targetLine === undefined
          ? -1
          : visibleLines.findIndex(l => l.lineNumber === targetLine);
      if (targetIndex >= 0) {
        scrollTarget.current = { index: targetIndex, align: 'center' };
      } else if (isAtEnd.current && visibleLines.length > 0) {
        scrollTarget.current = { index: visibleLines.length - 1, align: 'end' };
      } else {
        scrollTarget.current = undefined;
      }
      if (scrollTarget.current) {
        scrollToTarget(list, scrollTarget.current);
      } else if (shouldRestore) {
        list?.scrollTo(unfiltered.current.scrollTop);
      }
    }, [
      isFiltered,
      list,
      logCount,
      resultLine,
      searchText,
      shouldWrap,
      stepCount,
      text,
      visibleLines,
    ]);

    useEffect(() => {
      // Not available in some environments, such as Jest with jsdom
      if (!list || !log.current || typeof ResizeObserver === 'undefined') {
        return undefined;
      }
      // The browser only keeps the distance to the start of the log when the
      // viewer gets another size or a horizontal scrollbar appears
      const observer = new ResizeObserver(() => {
        const { itemCount } = list.props;
        if (!scrollTarget.current && isAtEnd.current && itemCount > 0) {
          scrollTarget.current = { index: itemCount - 1, align: 'end' };
        }
        if (scrollTarget.current) {
          scrollToTarget(list, scrollTarget.current);
        }
      });
      observer.observe(log.current);
      return () => observer.disconnect();
    }, [list]);

    const { selectAll } = selection;
    const hash = selection.getHash();
    const writtenHash = useRef('');
    useEffect(() => {
      if (!lineLinks) {
        return;
      }
      if (hash) {
        window.history.replaceState(window.history.state, '', hash);
      } else if (
        // Something else on the page can have changed the hash
        writtenHash.current &&
        writtenHash.current === window.location.hash
      ) {
        const { pathname, search: query } = window.location;
        window.history.replaceState(
          window.history.state,
          '',
          `${pathname}${query}`,
        );
      }
      writtenHash.current = hash;
    }, [hash, lineLinks]);

    useEffect(() => {
      if (lineLinks && window.location.hash) {
        selectAll(window.location.hash);
        const match = window.location.hash.match(/^#lines-(\d+)/);
        linkedLine.current = match ? Number(match[1]) : undefined;
      }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      if (!message) {
        return undefined;
      }
      const timeout = setTimeout(
        () => setMessage(undefined),
        MESSAGE_TIMEOUT_MS,
      );
      return () => clearTimeout(timeout);
    }, [message]);

    const setRowHeight = useCallback(
      (lineNumber: number, size: number) => {
        // Lines without text have no height of their own
        const height = size || LINE_HEIGHT;
        if ((heights.current.get(lineNumber) ?? LINE_HEIGHT) === height) {
          return;
        }
        heights.current.set(lineNumber, height);
        list?.resetAfterIndex(0);
        // Lines are measured after scrolling to them, which moves the target
        if (scrollTarget.current) {
          scrollToTarget(list, scrollTarget.current);
        }
      },
      [list],
    );

    const handleUserScroll = () => {
      if (scrollTarget.current?.align === 'center' && log.current) {
        isAtEnd.current = getDistanceToEnd(log.current) <= FOLLOW_DISTANCE;
      }
      linkedLine.current = undefined;
      scrollTarget.current = undefined;
    };

    const handleScroll = (event: UIEvent) => {
      if (event.target !== log.current) {
        return;
      }
      const { scrollTop } = log.current;
      if (scrollTop === lastScrollTop.current) {
        // Scrolling sideways doesn't change whether new lines are followed
        return;
      }
      const distance = getDistanceToEnd(log.current);
      if (
        scrollTarget.current?.align === 'center' &&
        Math.abs(scrollTop - requestedScrollTop.current) > 1
      ) {
        // The browser can scroll without any user events, such as when finding
        // text
        linkedLine.current = undefined;
        scrollTarget.current = undefined;
      }
      const isFollowing = scrollTarget.current?.align === 'end';
      // The viewer also scrolls up by itself, such as to the end of a shorter
      // log
      const isOwnScroll =
        isFollowing && Math.abs(scrollTop - requestedScrollTop.current) <= 1;
      if (scrollTop < lastScrollTop.current && distance > 1 && !isOwnScroll) {
        // Scrolling up even a little stops following, since new lines would
        // otherwise keep moving the log back to the end
        isAtEnd.current = false;
        if (isFollowing) {
          scrollTarget.current = undefined;
        }
      } else {
        // The end moves when the last lines turn out to be higher
        isAtEnd.current = isFollowing || distance <= FOLLOW_DISTANCE;
      }
      lastScrollTop.current = scrollTop;
    };

    const handleSelectLine = (lineNumber: number, event: LineClickEvent) => {
      event.preventDefault();
      selection.setSelection(
        lineNumber,
        event.shiftKey,
        event.metaKey || event.ctrlKey,
      );
    };

    const copyWithMessage = async (value: string) => {
      try {
        await copyText(value);
        showMessage('Copied to clipboard');
      } catch {
        showMessage('Could not copy to clipboard');
      }
    };

    const handleCopySelection = async (lineNumber: number) => {
      const selectedText = selection.getSelectedText(lineNumber);
      if (selectedText !== undefined) {
        await copyWithMessage(selectedText);
      }
    };

    const itemData: LogRowData = {
      lines: visibleLines,
      selection,
      searchText: search.searchText,
      resultLine: search.resultLine,
      resultLineIndex: search.resultLineIndex,
      lineLinks,
      setRowHeight: shouldWrap ? setRowHeight : undefined,
      onSelectLine: handleSelectLine,
      onCopySelection: handleCopySelection,
    };

    return (
      <div
        ref={ref}
        className={getClassName('root', className)}
        style={style}
        data-on-bg={bg}
        onKeyDownCapture={handleUserScroll}
        onPointerDownCapture={handleUserScroll}
        onScrollCapture={handleScroll}
        onTouchMoveCapture={handleUserScroll}
        onWheelCapture={handleUserScroll}
      >
        <div className={getClassName('header')}>
          <div role="status" className={getClassName('message')}>
            {message && <span key={message.id}>{message.text}</span>}
          </div>
          <LogViewerControls
            search={search}
            onCopyLog={() => copyWithMessage(getPlainText(lines))}
            customActions={customActions}
          />
        </div>
        <div ref={content} className={getClassName('content')}>
          <VariableSizeList<LogRowData>
            ref={setList}
            outerRef={log}
            onScroll={({ scrollOffset, scrollUpdateWasRequested }) => {
              if (scrollUpdateWasRequested) {
                // The browser limits the offset to the end of the log
                requestedScrollTop.current =
                  log.current?.scrollTop ?? scrollOffset;
              } else if (
                scrollTarget.current &&
                log.current &&
                getDistanceToEnd(log.current) > 1
              ) {
                // A scroll event for an earlier position can replace a
                // requested scroll, if lines are measured in between
                scrollToTarget(list, scrollTarget.current);
              }
            }}
            className={getClassName('log')}
            height={contentSize?.height ?? 480}
            width={contentSize?.width ?? 640}
            itemCount={visibleLines.length}
            itemData={itemData}
            itemKey={(index, data) => data.lines[index].lineNumber}
            estimatedItemSize={LINE_HEIGHT}
            itemSize={index =>
              (shouldWrap &&
                heights.current.get(visibleLines[index].lineNumber)) ||
              LINE_HEIGHT
            }
          >
            {LogRow}
          </VariableSizeList>
        </div>
      </div>
    );
  },
);

LogViewer.displayName = 'LogViewer';
