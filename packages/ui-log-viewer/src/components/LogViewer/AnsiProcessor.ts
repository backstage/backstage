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

import ansiRegexMaker from 'ansi-regex';

const ansiRegex = ansiRegexMaker();
const newlineRegex = /\n\r?/g;
// Matches a style escape code and captures its parameters, e.g. "1;31"
// eslint-disable-next-line no-control-regex
const styleCodeRegex = /^\x1b\[([\d;]*)m$/;

// A mapping of how each escape code changes the modifiers
const codeModifiers = Object.fromEntries(
  Object.entries({
    0: () => ({}),
    1: m => ({ ...m, bold: true }),
    3: m => ({ ...m, italic: true }),
    4: m => ({ ...m, underline: true }),
    22: ({ bold: _, ...m }) => m,
    23: ({ italic: _, ...m }) => m,
    24: ({ underline: _, ...m }) => m,
    30: m => ({ ...m, foreground: 'black' }),
    31: m => ({ ...m, foreground: 'red' }),
    32: m => ({ ...m, foreground: 'green' }),
    33: m => ({ ...m, foreground: 'yellow' }),
    34: m => ({ ...m, foreground: 'blue' }),
    35: m => ({ ...m, foreground: 'magenta' }),
    36: m => ({ ...m, foreground: 'cyan' }),
    37: m => ({ ...m, foreground: 'white' }),
    39: ({ foreground: _, ...m }) => m,
    90: m => ({ ...m, foreground: 'grey' }),
    40: m => ({ ...m, background: 'black' }),
    41: m => ({ ...m, background: 'red' }),
    42: m => ({ ...m, background: 'green' }),
    43: m => ({ ...m, background: 'yellow' }),
    44: m => ({ ...m, background: 'blue' }),
    45: m => ({ ...m, background: 'magenta' }),
    46: m => ({ ...m, background: 'cyan' }),
    47: m => ({ ...m, background: 'white' }),
    49: ({ background: _, ...m }) => m,
  } as Record<string, (m: ChunkModifiers) => ChunkModifiers>).map(
    ([code, modifier]) => [`\x1b[${code}m`, modifier],
  ),
);

export type AnsiColor =
  | 'black'
  | 'red'
  | 'green'
  | 'yellow'
  | 'blue'
  | 'magenta'
  | 'cyan'
  | 'white'
  | 'grey';

export interface ChunkModifiers {
  foreground?: AnsiColor;
  background?: AnsiColor;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export interface AnsiChunk {
  text: string;
  modifiers: ChunkModifiers;
}

/**
 * Lowercases text for searching, without changing its length. A few characters
 * become longer in lowercase, which would shift the positions of the results.
 */
export function toSearchText(text: string): string {
  const lowerCase = text.toLowerCase();
  if (lowerCase.length === text.length) {
    return lowerCase;
  }
  return Array.from(text, char => {
    const lowerChar = char.toLowerCase();
    return lowerChar.length === char.length ? lowerChar : char;
  }).join('');
}

export class AnsiLine {
  text: string;
  readonly lineNumber: number;
  readonly chunks: AnsiChunk[];

  constructor(lineNumber: number = 1, chunks: AnsiChunk[] = []) {
    this.lineNumber = lineNumber;
    this.chunks = chunks;
    this.text = toSearchText(chunks.map(c => c.text).join(''));
  }

  lastChunk(): AnsiChunk | undefined {
    return this.chunks[this.chunks.length - 1];
  }
}

/** The text of the lines as it's shown, without color codes. */
export function getPlainText(lines: AnsiLine[]) {
  return lines
    .map(line => line.chunks.map(chunk => chunk.text).join(''))
    .join('\n');
}

export class AnsiProcessor {
  private text: string = '';
  /** Changes when the text is replaced instead of appended to */
  logCount = 0;
  private lines: AnsiLine[] = [];

  /**
   * Processes a chunk of text while keeping internal state that optimizes
   * subsequent processing that appends to the text.
   */
  process(text: string): AnsiLine[] {
    if (this.text === text) {
      return this.lines;
    }

    // Much faster than `startsWith` for long logs in Chromium
    if (this.text && text.slice(0, this.text.length) === this.text) {
      // The last line is processed again from its start, since the earlier text
      // can end in the middle of an escape code or a line break. It becomes a
      // new object, since the rendered lines are memoized by identity.
      const lastLineIndex = this.lines.length - 1;
      const lastLineStart = this.text.lastIndexOf('\n') + 1;
      // A slice keeps the whole text it comes from in memory. Taking the middle
      // of a joined string makes a copy, so that earlier texts can be released.
      // Firefox only copies when there is a character on both sides.
      const lastLineText = ` ${text.slice(lastLineStart)} `.slice(1, -1);
      const newLines = this.processLines(
        lastLineStart > 0 ? lastLineText.replace(/^\r/, '') : lastLineText,
        this.lines[lastLineIndex - 1]?.lastChunk()?.modifiers,
        lastLineIndex + 1,
      );
      const lines = this.lines.concat(newLines.slice(1));
      lines[lastLineIndex] = newLines[0];
      this.lines = lines;
    } else {
      this.lines = this.processLines(text);
      this.logCount += 1;
    }
    this.text = text;

    return this.lines;
  }

  // Split a chunk of text up into lines and process each line individually
  private processLines = (
    text: string,
    modifiers: ChunkModifiers = {},
    startingLineNumber: number = 1,
  ): AnsiLine[] => {
    const lines: AnsiLine[] = [];

    let currentModifiers = modifiers;
    let currentLineNumber = startingLineNumber;

    let prevIndex = 0;
    newlineRegex.lastIndex = 0;
    for (;;) {
      const match = newlineRegex.exec(text);
      if (!match) {
        const chunks = this.processText(
          text.slice(prevIndex),
          currentModifiers,
        );
        lines.push(new AnsiLine(currentLineNumber, chunks));
        return lines;
      }

      const line = text.slice(prevIndex, match.index);
      prevIndex = match.index + match[0].length;

      const chunks = this.processText(line, currentModifiers);
      lines.push(new AnsiLine(currentLineNumber, chunks));

      // Modifiers that are active in the last chunk are carried over to the next line
      currentModifiers =
        chunks[chunks.length - 1].modifiers ?? currentModifiers;
      currentLineNumber += 1;
    }
  };

  // Processing of a one individual text chunk
  private processText = (
    fullText: string,
    modifiers: ChunkModifiers,
  ): AnsiChunk[] => {
    const chunks: AnsiChunk[] = [];

    let currentModifiers = modifiers;

    let prevIndex = 0;
    ansiRegex.lastIndex = 0;
    for (;;) {
      const match = ansiRegex.exec(fullText);
      if (!match) {
        chunks.push({
          text: fullText.slice(prevIndex),
          modifiers: currentModifiers,
        });
        return chunks;
      }

      const text = fullText.slice(prevIndex, match.index);
      chunks.push({ text, modifiers: currentModifiers });

      // For every escape code that we encounter we keep track of where the
      // next chunk of text starts, and what modifiers it has
      prevIndex = match.index + match[0].length;
      currentModifiers = this.processCode(match[0], currentModifiers);
    }
  };

  private processCode = (
    code: string,
    modifiers: ChunkModifiers,
  ): ChunkModifiers => {
    const match = code.match(styleCodeRegex);
    if (!match) {
      return modifiers;
    }

    // A code with several parameters, like ESC[1;31m, is applied as if each
    // parameter was its own code. An empty parameter means 0 (reset).
    const params = match[1].split(';').map(p => (p === '' ? 0 : Number(p)));

    let currentModifiers = modifiers;
    for (let i = 0; i < params.length; i++) {
      // 38, 48 and 58 set an extended foreground, background or underline
      // color, followed by either 5;n or 2;r;g;b. Those colors are not
      // supported, but their arguments must be skipped so that they are not
      // read as other codes.
      if (params[i] === 38 || params[i] === 48 || params[i] === 58) {
        if (params[i + 1] === 5) {
          i += 2;
        } else if (params[i + 1] === 2) {
          i += 4;
        }
        continue;
      }
      currentModifiers =
        codeModifiers[`\x1b[${params[i]}m`]?.(currentModifiers) ??
        currentModifiers;
    }
    return currentModifiers;
  };
}
