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
import { isRecord, samePath, reportPath, reportSpan } from './reportUtils';

export const SARIF_SCHEMA =
  'https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json';

export function parseSarifReport(output: string): Record<string, unknown> & {
  runs: unknown[];
} {
  const report: unknown = JSON.parse(output);
  if (!isRecord(report) || !Array.isArray(report.runs)) {
    throw new Error('Invalid SARIF document');
  }
  return report as Record<string, unknown> & { runs: unknown[] };
}

function sarifRule(code: string): Record<string, unknown> {
  return {
    id: code,
    name: code.slice(code.lastIndexOf('/') + 1),
    shortDescription: {
      text:
        code === 'backstage/no-unexplained-suppressions'
          ? 'Suppression directives require useful explanations'
          : 'Oxlint CLI audit failure',
    },
    defaultConfiguration: { level: 'error' },
  };
}

function hasSarifDiagnostic(
  existing: unknown,
  diagnostic: AuditDiagnostic,
  cwd: string,
): boolean {
  if (!isRecord(existing) || existing.ruleId !== diagnostic.code) {
    return false;
  }
  const message = existing.message;
  const locations = existing.locations;
  if (
    !isRecord(message) ||
    message.text !== diagnostic.message ||
    !Array.isArray(locations)
  ) {
    return false;
  }
  const span = reportSpan(diagnostic);
  return locations.some(location => {
    if (!isRecord(location) || !isRecord(location.physicalLocation)) {
      return false;
    }
    const physical = location.physicalLocation;
    const artifact = physical.artifactLocation;
    const region = physical.region;
    return Boolean(
      diagnostic.filePath &&
        isRecord(artifact) &&
        typeof artifact.uri === 'string' &&
        samePath(artifact.uri, diagnostic.filePath, cwd) &&
        (!span ||
          (isRecord(region) &&
            region.startLine === span.start.line &&
            region.startColumn === span.start.codePointColumn)),
    );
  });
}

function appendSarifDiagnostics(
  report: Record<string, unknown> & { runs: unknown[] },
  diagnostics: AuditDiagnostic[],
  cwd: string,
): void {
  if (diagnostics.length === 0) {
    return;
  }
  if (report.runs.length === 0) {
    report.runs.push({ tool: { driver: { name: 'oxlint', rules: [] } } });
  }
  const run = report.runs[0];
  if (!isRecord(run) || !isRecord(run.tool) || !isRecord(run.tool.driver)) {
    throw new Error('Invalid SARIF run tool metadata');
  }
  const driver = run.tool.driver;
  const rules = driver.rules === undefined ? [] : driver.rules;
  if (!Array.isArray(rules)) {
    throw new Error('Invalid SARIF driver rule list');
  }
  const results = run.results === undefined ? [] : run.results;
  if (!Array.isArray(results)) {
    throw new Error('Invalid SARIF result list');
  }

  for (const diagnostic of diagnostics) {
    if (results.some(result => hasSarifDiagnostic(result, diagnostic, cwd))) {
      continue;
    }
    let ruleIndex = rules.findIndex(
      rule => isRecord(rule) && rule.id === diagnostic.code,
    );
    if (ruleIndex === -1) {
      ruleIndex = rules.length;
      rules.push(sarifRule(diagnostic.code));
    }
    const span = reportSpan(diagnostic);
    const physicalLocation: Record<string, unknown> = {};
    if (diagnostic.filePath) {
      physicalLocation.artifactLocation = {
        uri: reportPath(diagnostic.filePath, cwd),
      };
    }
    if (span) {
      physicalLocation.region = {
        startLine: span.start.line,
        startColumn: span.start.codePointColumn,
        endLine: span.end.line,
        endColumn: span.end.codePointColumn,
      };
    }
    results.push({
      ruleId: diagnostic.code,
      ruleIndex,
      level: 'error',
      message: { text: diagnostic.message },
      ...(Object.keys(physicalLocation).length > 0
        ? { locations: [{ physicalLocation }] }
        : {}),
    });
  }
  driver.rules = rules;
  run.results = results;
}

export function assembleSarif(
  parsed: Array<Record<string, unknown> & { runs: unknown[] }>,
  diagnostics: AuditDiagnostic[],
  cwd: string,
): string {
  const report =
    parsed.length === 1
      ? parsed[0]
      : {
          version: '2.1.0',
          $schema: SARIF_SCHEMA,
          runs: parsed.flatMap(group => group.runs),
        };
  appendSarifDiagnostics(report, diagnostics, cwd);
  return JSON.stringify(report);
}
