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

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import type { CliRepoRunBatchResult } from '@backstage/cli-node';
import { groupFlagsOf, runLintBatch } from './lintBatch';
import type { OxlintRunner } from './lintBatch';

function diagnostic(filename: string, severity: string, code: string) {
  return { code, filename, message: code, severity };
}

async function run(options: {
  dirs: string[];
  scriptArgs?: Record<string, string[]>;
  flagValues?: Record<string, unknown>;
  runner: OxlintRunner;
  loadModule?: (path: string) => Promise<unknown>;
}) {
  const results = new Array<CliRepoRunBatchResult>();
  const messages = new Array<string>();
  await runLintBatch({
    dirs: options.dirs,
    flagValues: options.flagValues ?? {},
    loadModule: options.loadModule,
    message: text => messages.push(text),
    report: result => results.push(result),
    runOxlint: options.runner,
    scriptArgs: options.scriptArgs ?? {},
    signal: new AbortController().signal,
  });
  const byDir = Object.fromEntries(results.map(r => [r.dir, r]));
  return { byDir, messages, results };
}

describe('runLintBatch', () => {
  let root: string;
  let restore: () => void;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'oxlint-batch-'));
    const override = overrideTargetPaths(root);
    restore = () => override.restore();
  });

  afterEach(() => {
    restore();
    rmSync(root, { force: true, recursive: true });
  });

  function addPackage(dir: string, configName: string, content = '{}') {
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, configName), content);
  }

  /** Records each process and answers with the given diagnostics */
  function fakeOxlint(
    diagnostics: ReturnType<typeof diagnostic>[] = [],
    result: { code?: number; stdout?: string; stderr?: string } = {},
  ) {
    const calls = new Array<string[]>();
    const runner: OxlintRunner = async ({ args, cwd }) => {
      expect(cwd).toBe(root);
      calls.push(args);
      await Promise.resolve();
      return {
        code: result.code ?? (diagnostics.length ? 1 : 0),
        stderr: result.stderr ?? '',
        stdout: result.stdout ?? JSON.stringify({ diagnostics }),
      };
    };
    return { calls, runner };
  }

  it('lints packages with nested-safe configs in one root process and reports each package', async () => {
    addPackage('packages/a', '.oxlintrc.json');
    addPackage('packages/b', '.oxlintrc.json');
    const { calls, runner } = fakeOxlint([
      diagnostic('packages/a/src/x.ts', 'error', 'eslint(no-debugger)'),
      diagnostic('packages/b/src/y.ts', 'warning', 'eslint(no-console)'),
    ]);

    const { byDir } = await run({
      dirs: ['packages/a', 'packages/b'],
      flagValues: { fix: true },
      runner,
    });

    expect(calls).toEqual([
      [
        '--format',
        'json',
        '--no-error-on-unmatched-pattern',
        '--fix',
        'packages/a',
        'packages/b',
      ],
    ]);
    expect(byDir['packages/a']).toMatchObject({
      status: 'fail',
      summary: '1 error',
    });
    expect(byDir['packages/a'].output).toContain(
      'packages/a/src/x.ts error eslint(no-debugger) (eslint(no-debugger))',
    );
    expect(byDir['packages/b']).toMatchObject({
      status: 'pass',
      summary: '1 warning',
    });
  });

  it('applies --max-warnings to each package on its own', async () => {
    addPackage('packages/a', '.oxlintrc.json');
    addPackage('packages/b', '.oxlintrc.json');
    const { runner } = fakeOxlint([
      diagnostic('packages/a/1.ts', 'warning', 'x'),
      diagnostic('packages/a/2.ts', 'warning', 'x'),
      diagnostic('packages/b/1.ts', 'warning', 'x'),
    ]);

    const { byDir } = await run({
      dirs: ['packages/a', 'packages/b'],
      flagValues: { maxWarnings: 1 },
      runner,
    });

    expect(byDir['packages/a'].status).toBe('fail');
    expect(byDir['packages/b'].status).toBe('pass');
  });

  it('declines packages whose config a root process does not discover or cannot nest', async () => {
    addPackage('packages/js', '.oxlintrc.js', 'module.exports = {};');
    addPackage('packages/ts', 'oxlint.config.ts', 'export default {};');
    addPackage(
      'packages/typed',
      '.oxlintrc.json',
      JSON.stringify({ options: { typeAware: true } }),
    );
    addPackage('packages/mts', 'oxlint.config.mts');
    mkdirSync(join(root, 'packages/inherits/src'), { recursive: true });
    writeFileSync(join(root, 'packages/.oxlintrc.json'), '{}');
    const { calls, runner } = fakeOxlint();

    const { byDir } = await run({
      dirs: [
        'packages/js',
        'packages/ts',
        'packages/typed',
        'packages/mts',
        'packages/inherits',
      ],
      loadModule: jest
        .fn()
        .mockResolvedValue({ options: { maxWarnings: 0, typeCheck: true } }),
      runner,
    });

    expect(byDir['packages/js']).toEqual({
      dir: 'packages/js',
      reason: '.oxlintrc.js is not discovered by nested config',
      status: 'decline',
    });
    expect(byDir['packages/ts'].reason).toBe(
      'oxlint.config.ts is not discovered by nested config',
    );
    expect(byDir['packages/typed'].reason).toBe(
      'config sets root-only option typeAware',
    );
    expect(byDir['packages/mts'].reason).toBe(
      'config sets root-only option maxWarnings, typeCheck',
    );
    expect(byDir['packages/inherits'].reason).toBe(
      `its Oxlint config is not in the package directory, but ${join(
        'packages',
        '.oxlintrc.json',
      )}`,
    );
    expect(calls).toEqual([]);
  });

  it('declines everything when the repository root has a config', async () => {
    addPackage('packages/a', '.oxlintrc.json');
    writeFileSync(join(root, '.oxlintrc.json'), '{}');
    const { calls, runner } = fakeOxlint();

    const { byDir } = await run({ dirs: ['packages/a'], runner });

    expect(byDir['packages/a'].status).toBe('decline');
    expect(byDir['packages/a'].reason).toContain('repository root has');
    expect(calls).toEqual([]);
  });

  it('groups packages by --type-aware and declines --type-check and other script arguments', async () => {
    for (const dir of ['a', 'b', 'c', 'd']) {
      addPackage(`packages/${dir}`, '.oxlintrc.json');
    }
    const { calls, runner } = fakeOxlint();

    const { byDir } = await run({
      dirs: ['packages/a', 'packages/b', 'packages/c', 'packages/d'],
      runner,
      scriptArgs: {
        'packages/a': [],
        'packages/b': ['--type-aware'],
        'packages/c': ['--type-check'],
        'packages/d': ['--max-warnings', '0'],
      },
    });

    expect(calls.map(args => args.slice(3))).toEqual([
      ['packages/a'],
      ['--type-aware', 'packages/b'],
    ]);
    expect(byDir['packages/c']).toMatchObject({
      reason:
        'its script passes --type-check, whose TypeScript diagnostics can differ in a root process',
      status: 'decline',
    });
    expect(byDir['packages/d']).toMatchObject({
      reason:
        'its script passes --max-warnings 0, which a batch does not support',
      status: 'decline',
    });
  });

  it('declines a group whose process fails or prints no JSON report', async () => {
    addPackage('packages/a', '.oxlintrc.json');
    const { runner } = fakeOxlint([], {
      code: 1,
      stdout: 'Failed to parse oxlint configuration file.',
    });

    const { byDir, messages } = await run({ dirs: ['packages/a'], runner });

    expect(byDir['packages/a']).toEqual({
      dir: 'packages/a',
      reason:
        'root Oxlint process failed: its output is not a JSON report: Failed to parse oxlint configuration file.',
      status: 'decline',
    });
    expect(messages).toEqual([
      '1 package(s) are linted per package instead, the root Oxlint process failed: its output is not a JSON report: Failed to parse oxlint configuration file.',
    ]);

    const crashed = fakeOxlint([], { code: 2, stderr: 'boom\n', stdout: '' });
    const second = await run({ dirs: ['packages/a'], runner: crashed.runner });
    expect(second.byDir['packages/a'].reason).toBe(
      'root Oxlint process failed: boom',
    );
  });
});

describe('groupFlagsOf', () => {
  it('maps the type-aware flags and rejects anything else', () => {
    expect(groupFlagsOf([])).toEqual({ typeAware: false });
    expect(groupFlagsOf(['--type-aware'])).toEqual({ typeAware: true });
    expect(groupFlagsOf(['--type-aware', '--type-check'])).toHaveProperty(
      'reason',
    );
    expect(groupFlagsOf(['--fix'])).toEqual({
      reason: 'its script passes --fix, which a batch does not support',
    });
  });
});
