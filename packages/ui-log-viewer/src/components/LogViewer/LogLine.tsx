/*
 * Copyright 2021 The Backstage Authors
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

import { Fragment, useEffect, useMemo, useRef } from 'react';
import { find } from 'linkifyjs';
import type { AnsiChunk, AnsiLine } from './AnsiProcessor';
import { getClassName } from './styles';

export function findSearchResults(text: string, searchText: string) {
  if (!searchText || !text.includes(searchText)) {
    return undefined;
  }
  const searchResults = new Array<{ start: number; end: number }>();
  let offset = 0;
  for (;;) {
    const start = text.indexOf(searchText, offset);
    if (start === -1) {
      break;
    }
    const end = start + searchText.length;
    searchResults.push({ start, end });
    offset = end;
  }
  return searchResults;
}

export interface HighlightAnsiChunk extends AnsiChunk {
  highlight?: number;
}

export function calculateHighlightedChunks(
  line: AnsiLine,
  searchText: string,
): HighlightAnsiChunk[] {
  const results = findSearchResults(line.text, searchText);
  if (!results) {
    return line.chunks;
  }

  const chunks = new Array<HighlightAnsiChunk>();

  let lineOffset = 0;
  let resultIndex = 0;
  let result = results[resultIndex];
  for (const chunk of line.chunks) {
    const { text, modifiers } = chunk;
    if (!result || lineOffset + text.length < result.start) {
      chunks.push(chunk);
      lineOffset += text.length;
      continue;
    }

    let localOffset = 0;
    while (result) {
      const localStart = Math.max(result.start - lineOffset, 0);
      if (localStart > text.length) {
        break; // The next result is not in this chunk
      }

      const localEnd = Math.min(result.end - lineOffset, text.length);

      const hasTextBeforeResult = localStart > localOffset;
      if (hasTextBeforeResult) {
        chunks.push({ text: text.slice(localOffset, localStart), modifiers });
      }
      const hasResultText = localEnd > localStart;
      if (hasResultText) {
        chunks.push({
          modifiers,
          highlight: resultIndex,
          text: text.slice(localStart, localEnd),
        });
      }

      localOffset = localEnd;

      const foundCompleteResult = result.end - lineOffset === localEnd;
      if (foundCompleteResult) {
        resultIndex += 1;
        result = results[resultIndex];
      } else {
        break; // The rest of the result is in the following chunks
      }
    }

    const hasTextAfterResult = localOffset < text.length;
    if (hasTextAfterResult) {
      chunks.push({ text: text.slice(localOffset), modifiers });
    }

    lineOffset += text.length;
  }

  return chunks;
}

const linkifyOptions = {
  // Without this, file names such as README.md become links too
  validate: (value: string) => /^https?:\/\//i.test(value),
};

function findLinks(text: string) {
  // An address ends at a quote or a backslash, which matters for logs in
  // compact JSON. Single quotes are allowed in addresses, so they only count
  // before punctuation, or when the address also starts with one.
  const partRegex =
    /'(https?:\/\/[^"'`\\]+)|(?:[^"'`\\]|'(?!https?:\/\/|[,:;\]}<>]))+/gi;
  return Array.from(text.matchAll(partRegex)).flatMap(match => {
    const [part, quotedAddress] = match;
    const offset = match.index! + (quotedAddress ? 1 : 0);
    return find(quotedAddress ?? part, linkifyOptions).map(link => ({
      href: link.href,
      start: offset + link.start,
      end: offset + link.end,
    }));
  });
}

type LogLinePart = { href?: string; chunks: HighlightAnsiChunk[] };

/**
 * Groups the chunks into links and the text between them. The links are found
 * in the whole line, since colors and search results can split an address.
 */
export function splitAtLinks(chunks: HighlightAnsiChunk[]): LogLinePart[] {
  const links = findLinks(chunks.map(c => c.text).join(''));
  if (links.length === 0) {
    return [{ chunks }];
  }

  const parts = new Array<LogLinePart>();
  let offset = 0;
  const takeUntil = (end: number, href?: string) => {
    const part: LogLinePart = { href, chunks: [] };
    let chunkStart = 0;
    for (const chunk of chunks) {
      const text = chunk.text.slice(
        Math.max(offset - chunkStart, 0),
        Math.max(end - chunkStart, 0),
      );
      if (text) {
        part.chunks.push({ ...chunk, text });
      }
      chunkStart += chunk.text.length;
    }
    if (part.chunks.length > 0) {
      parts.push(part);
    }
    offset = end;
  };

  for (const link of links) {
    takeUntil(link.start);
    takeUntil(link.end, link.href);
  }
  takeUntil(Infinity);

  return parts;
}

export interface LogLineProps {
  line: AnsiLine;
  searchText: string;
  highlightResultIndex?: number;
  /** Set when lines wrap, to report the height of the line */
  setRowHeight?: (lineNumber: number, size: number) => void;
}

export function LogLine({
  line,
  searchText,
  highlightResultIndex,
  setRowHeight,
}: LogLineProps) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const parts = useMemo(
    () => splitAtLinks(calculateHighlightedChunks(line, searchText)),
    [line, searchText],
  );

  useEffect(() => {
    const element = lineRef.current;
    if (!element || !setRowHeight) {
      return undefined;
    }
    const report = () => setRowHeight(line.lineNumber, element.offsetHeight);
    report();
    // Not available in some environments, such as Jest with jsdom
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    // The height also changes when the viewer gets another width
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, [line, setRowHeight]);

  const elements = useMemo(() => {
    const renderChunks = (chunks: HighlightAnsiChunk[]) =>
      chunks.map(({ text, modifiers, highlight }, index) => {
        let highlightState: 'match' | 'current' | undefined;
        if (highlight !== undefined) {
          highlightState =
            highlight === highlightResultIndex ? 'current' : 'match';
        }
        return (
          <span
            key={index}
            data-bold={modifiers.bold}
            data-italic={modifiers.italic}
            data-underline={modifiers.underline}
            data-foreground={modifiers.foreground}
            data-background={modifiers.background}
            data-highlight={highlightState}
          >
            {text}
          </span>
        );
      });

    return parts.map(({ href, chunks }, index) =>
      href ? (
        <a key={index} href={href} target="_blank" rel="noopener noreferrer">
          {renderChunks(chunks)}
        </a>
      ) : (
        <Fragment key={index}>{renderChunks(chunks)}</Fragment>
      ),
    );
  }, [parts, highlightResultIndex]);

  return (
    <span
      ref={lineRef}
      className={getClassName('text')}
      data-wrap={setRowHeight ? true : undefined}
    >
      {elements}
    </span>
  );
}
