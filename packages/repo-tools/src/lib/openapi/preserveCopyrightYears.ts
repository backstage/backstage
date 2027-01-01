/*
 * Copyright 2027 The Backstage Authors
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

import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

async function readTsFiles(dir: string): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  if (!existsSync(dir)) {
    return files;
  }
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.ts')) {
      const path = join(entry.parentPath, entry.name);
      files.set(path, await readFile(path, 'utf8'));
    }
  }
  return files;
}

// True if the only differences are years on copyright lines in the header
// comment at the top of the file, so that any other change always counts
function differsOnlyInCopyrightYear(before: string, after: string) {
  const beforeLines = before.split('\n');
  const afterLines = after.split('\n');
  if (beforeLines.length !== afterLines.length) {
    return false;
  }
  const headerEnd = findHeaderEnd(beforeLines);
  return beforeLines.every((line, i) => {
    const other = afterLines[i];
    if (line === other) {
      return true;
    }
    return (
      i < headerEnd &&
      /copyright|©|\(c\)/i.test(line) &&
      line.replace(/\d{4}/g, '') === other.replace(/\d{4}/g, '')
    );
  });
}

// The index of the first line after the header, which is either the first
// block comment or the leading line comments
function findHeaderEnd(lines: string[]) {
  const start = lines.findIndex(line => line.trim() !== '');
  if (start === -1) {
    return 0;
  }
  if (lines[start].trimStart().startsWith('/*')) {
    const end = lines.findIndex((line, i) => i >= start && line.includes('*/'));
    return end === -1 ? 0 : end + 1;
  }
  const end = lines.findIndex(
    (line, i) => i >= start && !line.trimStart().startsWith('//'),
  );
  return end === -1 ? lines.length : end;
}

// Generated files start with an empty `//` comment, which a header rule that
// replaces the first comment swaps for the header. Rules that insert the header
// above it leave it behind, right after the header comment.
const LEFTOVER_PLACEHOLDER =
  /^(\s*\/\*[\s\S]*?\*\/\r?\n(?:\r?\n)?)\/\/[ \t]*\r?\n/;

/**
 * Generated files are rewritten from scratch, and lint fixes add a copyright
 * header with the current year. This takes a snapshot of the TypeScript files
 * in a directory, and returns a function to call after the lint fixes. It
 * removes leftover header placeholders, and restores the files whose only
 * change is the copyright year, so that regenerating doesn't bump it.
 */
export async function preserveCopyrightYears(
  dir: string,
): Promise<() => Promise<void>> {
  const before = await readTsFiles(dir);
  return async () => {
    for (const [path, generated] of await readTsFiles(dir)) {
      const content = generated.replace(LEFTOVER_PLACEHOLDER, '$1');
      const old = before.get(path);
      if (
        old !== undefined &&
        old !== content &&
        differsOnlyInCopyrightYear(old, content)
      ) {
        await writeFile(path, old);
      } else if (content !== generated) {
        await writeFile(path, content);
      }
    }
  };
}
