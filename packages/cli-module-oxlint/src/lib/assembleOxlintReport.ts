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

import { assembleJson, parseJsonReport } from './report/json';
import { SARIF_SCHEMA, assembleSarif, parseSarifReport } from './report/sarif';
import { assembleGitlab } from './report/gitlab';
import { appendTextDiagnostics } from './report/text';
import { assembleXml } from './report/xml';
import { countReportWarnings } from './report/warnings';
import type { AuditDiagnostic, JsonReport } from './report/types';

export function assembleOxlintReport(
  reports: string[],
  format: string,
  diagnostics: AuditDiagnostic[],
  cwd: string,
): {
  output: string;
  errors: string[];
  warningCounts: Array<number | undefined>;
} {
  const assembled = assembleOxlintReportOutput(
    reports,
    format,
    diagnostics,
    cwd,
  );
  return {
    ...assembled,
    warningCounts: reports.map(report => countReportWarnings(format, report)),
  };
}

function assembleOxlintReportOutput(
  reports: string[],
  format: string,
  diagnostics: AuditDiagnostic[],
  cwd: string,
): { output: string; errors: string[] } {
  const errors: string[] = [];
  if (format === 'json') {
    if (reports.length === 0) {
      return {
        output: assembleJson(
          [
            {
              diagnostics: [],
              number_of_files: 0,
              number_of_rules: 0,
              threads_count: 0,
              start_time: 0,
            },
          ],
          diagnostics,
          cwd,
        ),
        errors,
      };
    }
    const parsed: JsonReport[] = [];
    for (const [index, report] of reports.entries()) {
      if (!report) {
        errors.push(
          `Oxlint produced no JSON report for config group ${index + 1}`,
        );
        continue;
      }
      try {
        parsed.push(parseJsonReport(report));
      } catch (error) {
        errors.push(
          `Invalid Oxlint JSON report from group ${index + 1}: ${String(
            error,
          )}`,
        );
      }
    }
    return {
      output: parsed.length ? assembleJson(parsed, diagnostics, cwd) : '',
      errors,
    };
  }
  if (format === 'sarif') {
    if (reports.length === 0) {
      return {
        output: JSON.stringify({
          version: '2.1.0',
          $schema: SARIF_SCHEMA,
          runs: [],
        }),
        errors,
      };
    }
    const parsed: Array<Record<string, unknown> & { runs: unknown[] }> = [];
    for (const [index, report] of reports.entries()) {
      if (!report) {
        errors.push(
          `Oxlint produced no SARIF report for config group ${index + 1}`,
        );
        continue;
      }
      try {
        parsed.push(parseSarifReport(report));
      } catch (error) {
        errors.push(
          `Invalid Oxlint SARIF report from group ${index + 1}: ${String(
            error,
          )}`,
        );
      }
    }
    if (parsed.length === 0) {
      return { output: '', errors };
    }
    try {
      return { output: assembleSarif(parsed, diagnostics, cwd), errors };
    } catch (error) {
      errors.push(`Could not merge Oxlint SARIF report: ${String(error)}`);
      return { output: '', errors };
    }
  }
  if (format === 'gitlab') {
    return {
      output: assembleGitlab(reports, diagnostics, cwd, errors),
      errors,
    };
  }
  if (format === 'checkstyle' || format === 'junit') {
    return {
      output: assembleXml(reports, format, diagnostics, cwd, errors),
      errors,
    };
  }
  return {
    output: appendTextDiagnostics(reports, diagnostics, format, cwd),
    errors,
  };
}
