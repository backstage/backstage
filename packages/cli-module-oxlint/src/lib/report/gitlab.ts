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

import { createHash } from 'node:crypto';
import type { AuditDiagnostic } from './types';
import { isRecord, pathKey, reportPath, reportSpan } from './reportUtils';

function gitlabPath(filePath: string, cwd: string): string {
  return reportPath(filePath, cwd);
}

function gitlabDiagnostic(
  diagnostic: AuditDiagnostic,
  cwd: string,
): Record<string, unknown> {
  const span = reportSpan(diagnostic);
  const path = diagnostic.filePath
    ? gitlabPath(diagnostic.filePath, cwd)
    : 'oxlint-audit';
  const line = span?.start.line ?? diagnostic.line ?? 1;
  const endLine = span?.end.line ?? line;
  const fingerprint = createHash('sha256')
    .update(
      `${diagnostic.code}\0${path}\0${line}\0${span?.start.byteColumn ?? 0}\0${
        diagnostic.message
      }`,
    )
    .digest('hex');
  return {
    description: diagnostic.message,
    check_name: diagnostic.code,
    fingerprint,
    severity: 'critical',
    location: { path, lines: { begin: line, end: endLine } },
  };
}

function gitlabDiagnosticKey(diagnostic: AuditDiagnostic, cwd: string): string {
  const span = reportSpan(diagnostic);
  const path = pathKey(diagnostic.filePath ?? 'oxlint-audit', cwd);
  return `${diagnostic.code}\0${diagnostic.message}\0${path}\0${
    span?.start.line ?? diagnostic.line ?? 1
  }`;
}

function existingGitlabDiagnosticKey(
  value: unknown,
  cwd: string,
): string | undefined {
  if (
    !isRecord(value) ||
    typeof value.check_name !== 'string' ||
    typeof value.description !== 'string' ||
    !isRecord(value.location) ||
    typeof value.location.path !== 'string' ||
    !isRecord(value.location.lines) ||
    typeof value.location.lines.begin !== 'number'
  ) {
    return undefined;
  }
  return `${value.check_name}\0${value.description}\0${pathKey(
    value.location.path,
    cwd,
  )}\0${value.location.lines.begin}`;
}

export function assembleGitlab(
  reports: string[],
  diagnostics: AuditDiagnostic[],
  cwd: string,
  errors: string[],
): string {
  const parsed: Record<string, unknown>[] = [];
  let validReports = 0;
  for (const [index, report] of reports.entries()) {
    if (!report) {
      errors.push(
        `Oxlint produced no GitLab report for config group ${index + 1}`,
      );
      continue;
    }
    try {
      const value: unknown = JSON.parse(report);
      if (!Array.isArray(value) || !value.every(isRecord)) {
        throw new Error('Invalid GitLab Code Quality document');
      }
      parsed.push(...value);
      validReports += 1;
    } catch (error) {
      errors.push(
        `Invalid Oxlint GitLab report from group ${index + 1}: ${String(
          error,
        )}`,
      );
    }
  }
  if (validReports === 0 && reports.length > 0) {
    return '';
  }
  const existingCounts = new Map<string, number>();
  for (const item of parsed) {
    const key = existingGitlabDiagnosticKey(item, cwd);
    if (key) {
      existingCounts.set(key, (existingCounts.get(key) ?? 0) + 1);
    }
  }
  const auditCounts = new Map<string, number>();
  for (const diagnostic of diagnostics) {
    const key = gitlabDiagnosticKey(diagnostic, cwd);
    auditCounts.set(key, (auditCounts.get(key) ?? 0) + 1);
  }
  const addedCounts = new Map<string, number>();
  for (const diagnostic of diagnostics) {
    const key = gitlabDiagnosticKey(diagnostic, cwd);
    const added = addedCounts.get(key) ?? 0;
    if (added + (existingCounts.get(key) ?? 0) < (auditCounts.get(key) ?? 0)) {
      parsed.push(gitlabDiagnostic(diagnostic, cwd));
    }
    addedCounts.set(key, added + 1);
  }
  return JSON.stringify(parsed);
}
