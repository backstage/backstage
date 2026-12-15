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

import {
  attributeDiagnostics,
  countSeverities,
  evaluatePackage,
  formatCounts,
  formatDiagnostics,
  parseOxlintJsonReport,
} from './oxlintJsonReport';
import type { OxlintDiagnostic } from './oxlintJsonReport';

const diagnostic = (
  filename: string | undefined,
  severity = 'warning',
): OxlintDiagnostic => ({
  message: `${severity} in ${filename}`,
  code: 'eslint(no-console)',
  severity,
  ...(filename !== undefined ? { filename } : {}),
  labels: [{ span: { column: 7, line: 3 } }],
});

describe('parseOxlintJsonReport', () => {
  it('parses the diagnostics and rejects anything else', () => {
    const report = {
      diagnostics: [diagnostic('packages/a/src/x.ts')],
      number_of_files: 1,
    };
    expect(parseOxlintJsonReport(JSON.stringify(report))).toEqual(
      report.diagnostics,
    );
    expect(() =>
      parseOxlintJsonReport('Failed to parse oxlint configuration file.\n'),
    ).toThrow(
      'its output is not a JSON report: Failed to parse oxlint configuration file.',
    );
    expect(() => parseOxlintJsonReport('')).toThrow(
      /^its output is not a JSON report$/,
    );
    expect(() => parseOxlintJsonReport('{"number_of_files":1}')).toThrow(
      'no diagnostics list',
    );
    expect(() =>
      parseOxlintJsonReport('{"diagnostics":[{"message":"m"}]}'),
    ).toThrow('malformed diagnostic');
  });
});

describe('attributeDiagnostics', () => {
  const allDirs = ['packages/a', 'packages/a/nested', 'packages/ab'];

  it('attributes files to the package with the longest matching directory', () => {
    const byDir = attributeDiagnostics({
      allDirs,
      diagnostics: [
        diagnostic('packages/a/src/x.ts'),
        diagnostic('packages/a/nested/src/y.ts'),
        diagnostic('packages/ab/src/z.ts'),
        // Absolute and Windows paths are normalized against the root
        diagnostic('/repo/packages/a/src/abs.ts'),
        diagnostic('packages\\ab\\src\\win.ts'),
      ],
      groupDirs: allDirs,
      rootDir: '/repo',
    });

    expect(
      Object.fromEntries(
        [...byDir].map(([dir, list]) => [dir, list.map(d => d.filename)]),
      ),
    ).toEqual({
      'packages/a': ['packages/a/src/x.ts', 'packages/a/src/abs.ts'],
      'packages/a/nested': ['packages/a/nested/src/y.ts'],
      'packages/ab': ['packages/ab/src/z.ts', 'packages/ab/src/win.ts'],
    });
  });

  it('drops files of packages linted by another process', () => {
    const byDir = attributeDiagnostics({
      allDirs,
      diagnostics: [
        diagnostic('packages/a/src/x.ts'),
        diagnostic('packages/a/nested/src/y.ts'),
      ],
      groupDirs: ['packages/a'],
      rootDir: '/repo',
    });
    expect([...byDir.keys()]).toEqual(['packages/a']);
    expect(byDir.get('packages/a')).toHaveLength(1);
  });

  it('throws for a diagnostic without a file or owning package', () => {
    expect(() =>
      attributeDiagnostics({
        allDirs,
        diagnostics: [diagnostic(undefined)],
        groupDirs: allDirs,
        rootDir: '/repo',
      }),
    ).toThrow('a diagnostic without a file');
    expect(() =>
      attributeDiagnostics({
        allDirs,
        diagnostics: [diagnostic('plugins/other/src/x.ts')],
        groupDirs: allDirs,
        rootDir: '/repo',
      }),
    ).toThrow('plugins/other/src/x.ts, which is outside every linted package');
  });
});

describe('counting and formatting', () => {
  it('counts severities, treating anything else as non-failing', () => {
    const diagnostics = [
      diagnostic('a.ts', 'error'),
      diagnostic('a.ts', 'warning'),
      diagnostic('a.ts', 'warning'),
      diagnostic('a.ts', 'advice'),
    ];
    const counts = countSeverities(diagnostics);
    expect(counts).toEqual({ errors: 1, other: 1, warnings: 2 });
    expect(formatCounts(counts)).toBe(
      '1 error, 2 warnings, 1 other diagnostic',
    );
    expect(formatCounts({ errors: 0, other: 0, warnings: 0 })).toBeUndefined();
  });

  it('formats diagnostics as plain lines with help and a summary', () => {
    expect(
      formatDiagnostics([
        { ...diagnostic('packages/a/x.ts', 'error'), help: 'Remove it' },
        {
          filename: 'packages/a/y.ts',
          message: 'no span',
          severity: 'warning',
        },
      ]),
    ).toBe(
      [
        'packages/a/x.ts:3:7 error error in packages/a/x.ts (eslint(no-console))',
        '  help: Remove it',
        'packages/a/y.ts warning no span',
        'Found 1 error, 1 warning.',
        '',
      ].join('\n'),
    );
    expect(formatDiagnostics([])).toBe('');
  });
});

const warnings = (count: number) =>
  Array.from({ length: count }, (_, i) => diagnostic(`a/src/${i}.ts`));

describe('evaluatePackage', () => {
  it('fails on errors, and on more warnings than the limit', () => {
    expect(evaluatePackage({ diagnostics: [], dir: 'a' })).toEqual({
      dir: 'a',
      status: 'pass',
    });
    expect(
      evaluatePackage({
        diagnostics: [diagnostic('a/x.ts', 'error')],
        dir: 'a',
      }).status,
    ).toBe('fail');
    expect(
      evaluatePackage({ diagnostics: warnings(2), dir: 'a', maxWarnings: 2 }),
    ).toMatchObject({ status: 'pass', summary: '2 warnings' });
    expect(
      evaluatePackage({ diagnostics: warnings(3), dir: 'a', maxWarnings: 2 })
        .status,
    ).toBe('fail');
  });

  it('allows any number of warnings without a limit or with -1', () => {
    expect(evaluatePackage({ diagnostics: warnings(5), dir: 'a' }).status).toBe(
      'pass',
    );
    expect(
      evaluatePackage({ diagnostics: warnings(5), dir: 'a', maxWarnings: -1 })
        .status,
    ).toBe('pass');
  });
});
