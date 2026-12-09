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

import type { AuditDiagnostic } from './types';
import { reportPath, reportSpan } from './reportUtils';

function escapeGitHubProperty(value: string): string {
  return value
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A')
    .replace(/:/g, '%3A')
    .replace(/,/g, '%2C');
}

function escapeGitHubData(value: string): string {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

function textDiagnostic(
  diagnostic: AuditDiagnostic,
  format: string,
  cwd: string,
): string {
  const span = reportSpan(diagnostic);
  const filePath = diagnostic.filePath
    ? reportPath(diagnostic.filePath, cwd)
    : 'Oxlint suppression audit';
  const line = span?.start.line ?? diagnostic.line;
  const column =
    span?.start.byteColumn ??
    (diagnostic.column === undefined ? undefined : diagnostic.column + 1);
  const location =
    line === undefined
      ? filePath
      : `${filePath}:${line}${column === undefined ? '' : `:${column}`}`;

  if (format === 'github') {
    return `::error file=${escapeGitHubProperty(filePath)}${
      line === undefined ? '' : `,line=${line}`
    }${
      span
        ? `,endLine=${span.end.line},col=${span.start.byteColumn},endColumn=${span.end.byteColumn}`
        : ''
    },title=${escapeGitHubProperty(diagnostic.code)}::${escapeGitHubData(
      diagnostic.message,
    )}`;
  }
  if (format === 'unix') {
    return `${location}: ${diagnostic.message} [Error/${diagnostic.code}]`;
  }
  if (format === 'stylish') {
    return `${filePath}\n  ${line ?? 1}:${column ?? 1}  error  ${
      diagnostic.message
    }  ${diagnostic.code}`;
  }
  return `error ${diagnostic.code}: ${diagnostic.message}\n  --> ${location}`;
}

function alreadyReportedInText(
  output: string,
  diagnostic: AuditDiagnostic,
  cwd: string,
): boolean {
  const span = reportSpan(diagnostic);
  const filePath = diagnostic.filePath
    ? reportPath(diagnostic.filePath, cwd)
    : 'Oxlint suppression audit';
  return (
    output.includes(diagnostic.code) &&
    output.includes(diagnostic.message) &&
    output.includes(filePath) &&
    (!span || output.includes(`${span.start.line}:${span.start.byteColumn}`))
  );
}

export function appendTextDiagnostics(
  reports: string[],
  diagnostics: AuditDiagnostic[],
  format: string,
  cwd: string,
): string {
  const nativeOutput = reports.filter(Boolean).join('\n');
  const added = diagnostics
    .filter(diagnostic => !alreadyReportedInText(nativeOutput, diagnostic, cwd))
    .map(diagnostic => textDiagnostic(diagnostic, format, cwd));
  if (added.length === 0) {
    return nativeOutput;
  }
  return [nativeOutput, ...added].filter(Boolean).join('\n');
}
