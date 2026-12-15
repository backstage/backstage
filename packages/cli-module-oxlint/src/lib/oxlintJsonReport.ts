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

import { isAbsolute, relative } from 'node:path';

/** One diagnostic of Oxlint's `--format json` report */
export interface OxlintDiagnostic {
  message: string;
  code?: string;
  severity: string;
  help?: string;
  /** The linted file, relative to the working directory of the process */
  filename?: string;
  labels?: { span?: { line?: number; column?: number } }[];
}

/** The diagnostic counts of a package, by severity */
export interface SeverityCounts {
  errors: number;
  warnings: number;
  /** Diagnostics of any other severity, such as advice, which never fail */
  other: number;
}

/**
 * Parses the stdout of an Oxlint process that ran with `--format json`.
 * Throws when the output is not a JSON report, for example when Oxlint
 * printed a configuration error instead.
 */
export function parseOxlintJsonReport(stdout: string): OxlintDiagnostic[] {
  let report: unknown;
  try {
    report = JSON.parse(stdout);
  } catch {
    const firstLine = stdout
      .split(/\r?\n/)
      .find(line => line.trim())
      ?.trim();
    throw new Error(
      `its output is not a JSON report${firstLine ? `: ${firstLine}` : ''}`,
    );
  }
  if (!hasDiagnosticsList(report)) {
    throw new TypeError('its JSON report has no diagnostics list');
  }
  const diagnostics = new Array<OxlintDiagnostic>();
  for (const diagnostic of report.diagnostics) {
    if (!isDiagnostic(diagnostic)) {
      throw new TypeError('its JSON report has a malformed diagnostic');
    }
    diagnostics.push(diagnostic);
  }
  return diagnostics;
}

function hasDiagnosticsList(
  value: unknown,
): value is { diagnostics: unknown[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'diagnostics' in value &&
    Array.isArray(value.diagnostics)
  );
}

/** The fields that the batch relies on; the rest are optional */
function isDiagnostic(value: unknown): value is OxlintDiagnostic {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string' &&
    'severity' in value &&
    typeof value.severity === 'string'
  );
}

/** A file path relative to the root, with forward slashes */
function normalizeFilename(filename: string, rootDir: string): string {
  const rel = isAbsolute(filename) ? relative(rootDir, filename) : filename;
  return rel.split('\\').join('/').replace(/^\.\//, '');
}

/** The directory that owns a file, by longest path prefix */
function findOwner(file: string, dirs: string[]): string | undefined {
  let owner: string | undefined;
  let ownerLength = -1;
  for (const dir of dirs) {
    const prefix = dir.replace(/\/+$/, '');
    // The repository root itself owns every file
    const isRoot = prefix === '' || prefix === '.';
    const length = isRoot ? 0 : prefix.length;
    const owns = isRoot || file === prefix || file.startsWith(`${prefix}/`);
    if (owns && length > ownerLength) {
      owner = dir;
      ownerLength = length;
    }
  }
  return owner;
}

/**
 * Attributes the diagnostics of one root-level process to the package
 * directories it linted, by the longest directory that prefixes the file.
 *
 * `groupDirs` are the directories that the process linted, and `allDirs`
 * every directory of the run. A file owned by a directory of the run that
 * the process did not lint, such as a nested package linted by another
 * process, is dropped here, since that package reports it on its own.
 * Throws when a diagnostic has no file, or a file outside every directory
 * of the run, since its package cannot be told.
 */
export function attributeDiagnostics(options: {
  diagnostics: OxlintDiagnostic[];
  groupDirs: string[];
  allDirs: string[];
  rootDir: string;
}): Map<string, OxlintDiagnostic[]> {
  const byDir = new Map<string, OxlintDiagnostic[]>(
    options.groupDirs.map(dir => [dir, []]),
  );
  for (const diagnostic of options.diagnostics) {
    if (!diagnostic.filename) {
      throw new Error(
        `it reported a diagnostic without a file: ${diagnostic.message}`,
      );
    }
    const file = normalizeFilename(diagnostic.filename, options.rootDir);
    const owner = findOwner(file, options.allDirs);
    if (owner === undefined) {
      throw new Error(
        `it reported a diagnostic for ${file}, which is outside every linted package`,
      );
    }
    byDir.get(owner)?.push({ ...diagnostic, filename: file });
  }
  return byDir;
}

export function countSeverities(
  diagnostics: OxlintDiagnostic[],
): SeverityCounts {
  const counts: SeverityCounts = { errors: 0, other: 0, warnings: 0 };
  for (const diagnostic of diagnostics) {
    if (diagnostic.severity === 'error') {
      counts.errors += 1;
    } else if (diagnostic.severity === 'warning') {
      counts.warnings += 1;
    } else {
      counts.other += 1;
    }
  }
  return counts;
}

function plural(count: number, singular: string, pluralForm: string) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** Describes the counts, for example `2 errors, 1 warning` */
export function formatCounts(counts: SeverityCounts): string | undefined {
  const parts = [
    ...(counts.errors ? [plural(counts.errors, 'error', 'errors')] : []),
    ...(counts.warnings
      ? [plural(counts.warnings, 'warning', 'warnings')]
      : []),
    ...(counts.other
      ? [plural(counts.other, 'other diagnostic', 'other diagnostics')]
      : []),
  ];
  return parts.length > 0 ? parts.join(', ') : undefined;
}

/**
 * Formats diagnostics as plain lines, one `file:line:col severity message
 * (code)` line per diagnostic with its help below, and a summary of the
 * counts at the end.
 */
export function formatDiagnostics(diagnostics: OxlintDiagnostic[]): string {
  if (diagnostics.length === 0) {
    return '';
  }
  const lines = new Array<string>();
  for (const diagnostic of diagnostics) {
    const span = diagnostic.labels?.find(label => label.span?.line)?.span;
    const location = span
      ? `${diagnostic.filename}:${span.line}:${span.column ?? 1}`
      : `${diagnostic.filename}`;
    const code = diagnostic.code ? ` (${diagnostic.code})` : '';
    lines.push(
      `${location} ${diagnostic.severity} ${diagnostic.message}${code}`,
    );
    if (diagnostic.help) {
      lines.push(`  help: ${diagnostic.help}`);
    }
  }
  lines.push(`Found ${formatCounts(countSeverities(diagnostics))}.`);
  return `${lines.join('\n')}\n`;
}

/** The evaluated result of one package of a lint run */
export interface PackageLintResult {
  dir: string;
  status: 'pass' | 'fail';
  summary?: string;
  output?: string;
}

/**
 * Decides the result of a package from its diagnostics, in the same way as
 * the exit code of a package-local Oxlint process: a package fails when it
 * has errors, or more warnings than `maxWarnings`. A negative or missing
 * `maxWarnings` allows any number of warnings.
 */
export function evaluatePackage(options: {
  dir: string;
  diagnostics: OxlintDiagnostic[];
  maxWarnings?: number;
}): PackageLintResult {
  const { dir, diagnostics, maxWarnings } = options;
  const counts = countSeverities(diagnostics);
  const failed =
    counts.errors > 0 ||
    (maxWarnings !== undefined &&
      maxWarnings >= 0 &&
      counts.warnings > maxWarnings);
  const summary = formatCounts(counts);
  const output = formatDiagnostics(diagnostics);
  return {
    dir,
    status: failed ? 'fail' : 'pass',
    ...(summary ? { summary } : {}),
    ...(output ? { output } : {}),
  };
}
