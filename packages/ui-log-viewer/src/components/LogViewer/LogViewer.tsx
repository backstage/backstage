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
} from 'react';
import { RiFileCopyLine } from '@remixicon/react';
import { ButtonIcon, useBgConsumer } from '@backstage/ui';
import copyToClipboard from 'copy-to-clipboard';
import AutoSizer from 'react-virtualized-auto-sizer';
import { type ListChildComponentProps, VariableSizeList } from 'react-window';
import { type AnsiLine, AnsiProcessor } from './AnsiProcessor';
import { LogLine } from './LogLine';
import { LogViewerControls } from './LogViewerControls';
import { getClassName } from './styles';
import type { LogViewerLabels, LogViewerProps } from './types';
import { useLogViewerSearch } from './useLogViewerSearch';
import { useLogViewerSelection } from './useLogViewerSelection';

const HEADER_HEIGHT = 48;
const LINE_HEIGHT = 20;
const MESSAGE_TIMEOUT_MS = 3000;

async function copyText(text: string) {
  // The clipboard API is missing when the page is served over plain HTTP
  if (window.navigator.clipboard) {
    await window.navigator.clipboard.writeText(text);
  } else if (!copyToClipboard(text)) {
    throw new Error('Could not copy to clipboard');
  }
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

const defaultLabels: LogViewerLabels = {
  search: 'Search',
  previousResult: 'Previous result',
  nextResult: 'Next result',
  filter: 'Only show matching lines',
  copyLog: 'Copy logs to clipboard',
  copyLines: 'Copy selected lines',
  downloadLog: 'Download logs',
  copied: 'Copied to clipboard',
  copyFailed: 'Could not copy to clipboard',
};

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
  copyLabel: string;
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
          aria-label={data.copyLabel}
          icon={<RiFileCopyLine size={14} />}
          onPress={() => data.onCopySelection(lineNumber)}
        />
      )}
      <a
        target="_self"
        href={`#lines-${lineNumber}`}
        aria-current={selection.isSelected(lineNumber) ? 'true' : undefined}
        className={getClassName('lineNumber')}
        onClick={event => data.onSelectLine(lineNumber, event)}
      >
        {lineNumber}
      </a>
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
    const { text, textWrap, onCopyLog, onDownloadLog, className, style } =
      props;
    const labels = { ...defaultLabels, ...props.labels };
    const { bg } = useBgConsumer();
    const [list, setList] = useState<VariableSizeList<LogRowData> | null>(null);
    const heights = useRef(new Map<number, number>());
    // Where the log was last scrolled to, until the user scrolls
    const scrollTarget = useRef<ScrollTarget>();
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

    useEffect(() => {
      // The list remembers the height at each index, which changes with the
      // filter and with wrapping
      list?.resetAfterIndex(0);
      const targetLine = search.resultLine ?? linkedLine.current;
      const targetIndex =
        targetLine === undefined
          ? -1
          : visibleLines.findIndex(l => l.lineNumber === targetLine);
      if (targetIndex >= 0) {
        scrollTarget.current = { index: targetIndex, align: 'center' };
      } else if (visibleLines.length > 0) {
        scrollTarget.current = { index: visibleLines.length - 1, align: 'end' };
      } else {
        scrollTarget.current = undefined;
      }
      if (scrollTarget.current) {
        scrollToTarget(list, scrollTarget.current);
      }
    }, [list, search.resultLine, search.stepCount, textWrap, visibleLines]);

    const { selectAll } = selection;
    const hash = selection.getHash();
    const hadSelection = useRef(false);
    useEffect(() => {
      if (hash) {
        window.history.replaceState(window.history.state, '', hash);
      } else if (hadSelection.current) {
        const { pathname, search: query } = window.location;
        window.history.replaceState(
          window.history.state,
          '',
          `${pathname}${query}`,
        );
      }
      hadSelection.current = Boolean(hash);
    }, [hash]);

    useEffect(() => {
      if (window.location.hash) {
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
      linkedLine.current = undefined;
      scrollTarget.current = undefined;
    };

    const handleSelectLine = (lineNumber: number, event: LineClickEvent) => {
      event.preventDefault();
      selection.setSelection(
        lineNumber,
        event.shiftKey,
        event.metaKey || event.ctrlKey,
      );
    };

    const handleCopySelection = async (lineNumber: number) => {
      const selectedText = selection.getSelectedText(lineNumber);
      if (selectedText === undefined) {
        return;
      }
      try {
        await copyText(selectedText);
        showMessage(labels.copied);
      } catch {
        showMessage(labels.copyFailed);
      }
    };

    const handleCopyLog = async () => {
      try {
        await onCopyLog?.();
        showMessage(labels.copied);
      } catch {
        showMessage(labels.copyFailed);
      }
    };

    const itemData: LogRowData = {
      lines: visibleLines,
      selection,
      searchText: search.searchText,
      resultLine: search.resultLine,
      resultLineIndex: search.resultLineIndex,
      copyLabel: labels.copyLines,
      setRowHeight: textWrap ? setRowHeight : undefined,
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
        onTouchMoveCapture={handleUserScroll}
        onWheelCapture={handleUserScroll}
      >
        <div className={getClassName('header')}>
          <div role="status" className={getClassName('message')}>
            {message && <span key={message.id}>{message.text}</span>}
          </div>
          <LogViewerControls
            search={search}
            labels={labels}
            onCopyLog={onCopyLog ? handleCopyLog : undefined}
            onDownloadLog={onDownloadLog}
          />
        </div>
        <AutoSizer>
          {({ height, width }: { height?: number; width?: number }) => (
            <VariableSizeList<LogRowData>
              ref={setList}
              className={getClassName('log')}
              height={Math.max((height ?? 480) - HEADER_HEIGHT, 0)}
              width={width ?? 640}
              itemCount={visibleLines.length}
              itemData={itemData}
              itemKey={(index, data) => data.lines[index].lineNumber}
              estimatedItemSize={LINE_HEIGHT}
              itemSize={index =>
                (textWrap &&
                  heights.current.get(visibleLines[index].lineNumber)) ||
                LINE_HEIGHT
              }
            >
              {LogRow}
            </VariableSizeList>
          )}
        </AutoSizer>
      </div>
    );
  },
);

LogViewer.displayName = 'LogViewer';
