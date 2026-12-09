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

import { relative, resolve, sep } from 'node:path';
import type { AuditDiagnostic, ReportPosition, ReportSpan } from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function reportPath(filePath: string, cwd: string): string {
  return relative(cwd, resolve(cwd, filePath)).split(sep).join('/');
}

export function pathKey(filePath: string, cwd: string): string {
  const normalized = resolve(cwd, filePath).replace(/[\\/]+/g, '/');
  return process.platform === 'win32'
    ? normalized.toLocaleLowerCase('en-US')
    : normalized;
}

export function samePath(left: string, right: string, cwd: string): boolean {
  return pathKey(left, cwd) === pathKey(right, cwd);
}

function offsetAt(source: string, line: number, column: number): number {
  const starts = [0];
  for (const match of source.matchAll(/\r\n|\r|\n|\u2028|\u2029/g)) {
    starts.push((match.index ?? 0) + match[0].length);
  }
  const start = starts[line - 1];
  if (start === undefined) {
    throw new Error(`Invalid line ${line} in suppression audit diagnostic`);
  }
  return Math.min(start + column, source.length);
}

function positionAt(source: string, offset: number): ReportPosition {
  const prefix = source.slice(0, offset);
  const lineParts = prefix.split(/\r\n|\r|\n|\u2028|\u2029/);
  const lineText = lineParts[lineParts.length - 1] ?? '';
  return {
    line: lineParts.length,
    byteColumn: Buffer.byteLength(lineText) + 1,
    codePointColumn: Array.from(lineText).length + 1,
    byteOffset: Buffer.byteLength(prefix),
  };
}

export function reportSpan(
  diagnostic: AuditDiagnostic,
): ReportSpan | undefined {
  if (
    diagnostic.source === undefined ||
    diagnostic.line === undefined ||
    diagnostic.column === undefined
  ) {
    return undefined;
  }
  const startOffset =
    diagnostic.offset ??
    offsetAt(diagnostic.source, diagnostic.line, diagnostic.column);
  const endOffset = startOffset + (diagnostic.length ?? 0);
  if (
    !Number.isInteger(startOffset) ||
    !Number.isInteger(endOffset) ||
    startOffset < 0 ||
    endOffset > diagnostic.source.length
  ) {
    throw new Error('Invalid UTF-16 span in suppression audit diagnostic');
  }
  const start = positionAt(diagnostic.source, startOffset);
  const end = positionAt(diagnostic.source, endOffset);
  return {
    start,
    end,
    byteLength: Buffer.byteLength(
      diagnostic.source.slice(startOffset, endOffset),
    ),
  };
}
