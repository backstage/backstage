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

import type { AuditDiagnostic, JsonReport } from './types';
import { isRecord, samePath, reportPath, reportSpan } from './reportUtils';

export function isJsonReport(value: unknown): value is JsonReport {
  return (
    isRecord(value) &&
    Array.isArray(value.diagnostics) &&
    typeof value.number_of_files === 'number' &&
    (typeof value.number_of_rules === 'number' ||
      value.number_of_rules === null) &&
    typeof value.threads_count === 'number' &&
    typeof value.start_time === 'number'
  );
}

export function parseJsonReport(output: string): JsonReport {
  const report: unknown = JSON.parse(output);
  if (!isJsonReport(report)) {
    throw new Error('Oxlint returned invalid JSON report metadata');
  }
  return report;
}

function jsonDiagnostic(
  diagnostic: AuditDiagnostic,
  cwd: string,
): Record<string, unknown> {
  const span = reportSpan(diagnostic);
  return {
    message: diagnostic.message,
    code: diagnostic.code,
    severity: 'error',
    causes: [],
    ...(diagnostic.filePath
      ? { filename: reportPath(diagnostic.filePath, cwd) }
      : {}),
    labels: span
      ? [
          {
            span: {
              offset: span.start.byteOffset,
              length: span.byteLength,
              line: span.start.line,
              column: span.start.byteColumn,
            },
          },
        ]
      : [],
    related: [],
  };
}

function hasJsonDiagnostic(
  existing: unknown,
  diagnostic: AuditDiagnostic,
  cwd: string,
): boolean {
  if (
    !isRecord(existing) ||
    existing.code !== diagnostic.code ||
    existing.message !== diagnostic.message ||
    typeof existing.filename !== 'string' ||
    !diagnostic.filePath ||
    !samePath(existing.filename, diagnostic.filePath, cwd)
  ) {
    return false;
  }
  const span = reportSpan(diagnostic);
  const labels = existing.labels;
  return Boolean(
    span &&
      Array.isArray(labels) &&
      labels.some(
        label =>
          isRecord(label) &&
          isRecord(label.span) &&
          label.span.line === span.start.line &&
          label.span.column === span.start.byteColumn,
      ),
  );
}

export function assembleJson(
  parsed: JsonReport[],
  diagnostics: AuditDiagnostic[],
  cwd: string,
): string {
  const report =
    parsed.length === 1
      ? { ...parsed[0], diagnostics: [...parsed[0].diagnostics] }
      : {
          diagnostics: parsed.flatMap(group => group.diagnostics),
          number_of_files: parsed.reduce(
            (total, group) => total + group.number_of_files,
            0,
          ),
          number_of_rules: null,
          threads_count: Math.max(
            0,
            ...parsed.map(group => group.threads_count),
          ),
          start_time: parsed.reduce(
            (total, group) => total + group.start_time,
            0,
          ),
          groups: parsed.map(
            ({ diagnostics: _diagnostics, ...metadata }) => metadata,
          ),
        };
  for (const diagnostic of diagnostics) {
    if (
      !report.diagnostics.some(existing =>
        hasJsonDiagnostic(existing, diagnostic, cwd),
      )
    ) {
      report.diagnostics.push(jsonDiagnostic(diagnostic, cwd));
    }
  }
  return JSON.stringify(report);
}
