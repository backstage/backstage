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

import path from 'node:path';
import { getEnvironmentConcurrency } from '../../concurrency/concurrency';
import { PackageGraph } from '../../monorepo';
import {
  formatForwardArgs,
  inspectPackageCommandScript,
  parseRepoArgs,
  parseScriptArgs,
} from './parseRepoArgs';
import {
  expandToDependents,
  buildPackageMatchers,
  findPackageOwner,
  matchPackages,
  selectPackages,
} from './selectPackages';

function pkg(name: string, scripts?: Record<string, string>, deps?: string[]) {
  return {
    dir: path.resolve('/repo/packages', name),
    packageJson: {
      name,
      version: '1.0.0',
      scripts,
      dependencies: Object.fromEntries((deps ?? []).map(d => [d, '*'])),
    },
  } as any;
}

describe('matchPackages', () => {
  const selected = [
    '@backstage/cli-node',
    '@backstage/cli-common',
    '@backstage/plugin-catalog',
    '@backstage/plugin-catalog-backend',
    'example-app',
  ].map(name => ({
    pkg: {
      dir: path.resolve('/repo', name.replace('@backstage/', '')),
      packageJson: { name },
    } as any,
    scriptArgs: [],
    scriptEnv: {},
  }));
  const names = (values: string[]) => {
    const { matched, unmatched } = matchPackages({
      selected,
      values,
      cwd: path.resolve('/repo/sub'),
    });
    return [matched.map(m => m.pkg.packageJson.name), unmatched];
  };

  it('matches names, globs with or without scope, and directories', () => {
    expect(names(['@backstage/cli-node', 'cli-common'])).toEqual([
      ['@backstage/cli-node', '@backstage/cli-common'],
      [],
    ]);
    expect(names(['plugin-catalog*'])).toEqual([
      ['@backstage/plugin-catalog', '@backstage/plugin-catalog-backend'],
      [],
    ]);
    expect(names(['@backstage/cli-*', 'example-?pp'])).toEqual([
      ['@backstage/cli-node', '@backstage/cli-common', 'example-app'],
      [],
    ]);
    expect(names(['../plugin-catalog', 'nope', 'cli.node'])).toEqual([
      ['@backstage/plugin-catalog'],
      ['nope', 'cli.node'],
    ]);
  });
});

describe('repo command helpers', () => {
  const packages = [
    pkg('a', { test: 'backstage-cli package test --maxWorkers=2' }),
    pkg('b', { test: 'backstage-cli package test' }, ['a']),
    pkg('c', { test: 'vitest' }, ['a']),
    pkg('d', { test: 'backstage-cli package test-other' }),
    pkg('e', undefined, ['b']),
  ];

  it('selects only packages whose script runs the package command', () => {
    const selected = selectPackages({
      packages,
      packageCommand: ['package', 'test'],
      scriptName: 'test',
    });
    expect(selected.map(s => [s.pkg.packageJson.name, s.scriptArgs])).toEqual([
      ['a', ['--maxWorkers=2']],
      ['b', []],
    ]);
    expect(
      parseScriptArgs("backstage-cli package test --a 'b c'", [
        'package',
        'test',
      ]),
    ).toEqual({ args: ['--a', 'b c'], env: {} });
    expect(
      parseScriptArgs('cross-env CI=true backstage-cli package test', [
        'package',
        'test',
      ]),
    ).toEqual({ args: [], env: { CI: 'true' } });
    expect(
      parseScriptArgs(
        'NODE_OPTIONS=--experimental-vm-modules backstage-cli package test',
        ['package', 'test'],
      )?.env,
    ).toEqual({ NODE_OPTIONS: '--experimental-vm-modules' });
    expect(
      parseScriptArgs('yarn backstage-cli package test --coverage', [
        'package',
        'test',
      ]),
    ).toEqual({ args: ['--coverage'], env: {} });
    expect(
      parseScriptArgs('pnpm backstage-cli package test --coverage', [
        'package',
        'test',
      ]),
    ).toEqual({ args: ['--coverage'], env: {} });
    expect(
      parseScriptArgs('pnpm exec backstage-cli package test', [
        'package',
        'test',
      ]),
    ).toEqual({ args: [], env: {} });
    expect(parseScriptArgs('vitest', ['package', 'test'])).toBeUndefined();
    expect(
      parseScriptArgs('echo backstage-cli package test', ['package', 'test']),
    ).toBeUndefined();
  });

  it('filters by changed packages with and without dependents', () => {
    const graph = PackageGraph.fromPackages(packages);
    const selected = selectPackages({
      packages,
      packageCommand: ['package', 'test'],
      scriptName: 'test',
    });
    const names = (includeDependents: boolean, changedNames: string[]) =>
      expandToDependents({
        selected,
        graph,
        changedNames,
        includeDependents,
      }).map(s => s.pkg.packageJson.name);

    expect(names(true, ['a'])).toEqual(['a', 'b']);
    expect(names(false, ['a'])).toEqual(['a']);
    expect(names(true, ['b'])).toEqual(['b']);
    expect(names(true, ['e'])).toEqual([]);
  });

  it('parses repo flags and selectors and rejects everything else', () => {
    expect(
      parseRepoArgs(
        [
          '--since',
          'main',
          '--no-include-dependents',
          'cli-node',
          '--watch',
          '--concurrency',
          '3',
          '--verbose',
        ],
        'repo test',
      ),
    ).toEqual({
      since: 'main',
      includeDependents: false,
      watch: true,
      concurrency: 3,
      verbose: true,
      successCache: false,
      successCacheDir: undefined,
      flagValues: expect.any(Object),
      packages: ['cli-node'],
    });
    expect(parseRepoArgs(['--since=x', 'src/'], 'repo test')).toMatchObject({
      since: 'x',
      includeDependents: undefined,
      watch: false,
      // The default depends on the CPU count and BACKSTAGE_CLI_CONCURRENCY
      concurrency: getEnvironmentConcurrency(),
      verbose: false,
      packages: ['src/'],
    });
    expect(
      parseRepoArgs(['-p', 'a', '--package', 'b*', '--package=c', 'x'], 'x'),
    ).toMatchObject({ packages: ['a', 'b*', 'c', 'x'] });
    expect(parseRepoArgs(['-pfoo', '-p', 'bar'], 'x').packages).toEqual([
      'foo',
      'bar',
    ]);
    expect(() =>
      parseRepoArgs(['cli-node', '-t', 'x'], 'repo run test'),
    ).toThrow('Unknown option "-t" for "repo run test"');
    expect(() =>
      parseRepoArgs(['a', '--', '-t', 'x'], 'repo run test'),
    ).toThrow("Arguments can't be passed to the package command");
    expect(parseRepoArgs(['--concurrency=2', 'a'], 'x')).toMatchObject({
      concurrency: 2,
      packages: ['a'],
    });
    expect(parseRepoArgs(['--include-dependents'], 'x').includeDependents).toBe(
      true,
    );
    const declared = {
      mode: { type: String },
      maxWarnings: { type: Number },
      fix: { type: Boolean },
      tag: { type: [String] },
    };
    const { packages: selectors, flagValues } = parseRepoArgs(
      [
        'a',
        '--mode',
        'production',
        '--max-warnings=3',
        '--no-fix',
        '--tag',
        'x',
        '--tag',
        'y',
      ],
      'x',
      declared,
    );
    expect(selectors).toEqual(['a']);
    expect(formatForwardArgs(declared, flagValues)).toEqual([
      '--mode',
      'production',
      '--max-warnings',
      '3',
      '--no-fix',
      '--tag',
      'x',
      '--tag',
      'y',
    ]);
    // Only the flags that are asked for are formatted
    expect(formatForwardArgs({ mode: declared.mode }, flagValues)).toEqual([
      '--mode',
      'production',
    ]);
  });

  it('expands inherited environment references in script assignments', () => {
    const original = process.env.NODE_OPTIONS;
    try {
      process.env.NODE_OPTIONS = '--existing';
      expect(
        parseScriptArgs(
          'NODE_OPTIONS="$NODE_OPTIONS --new" backstage-cli package test',
          ['package', 'test'],
        )?.env,
      ).toEqual({ NODE_OPTIONS: '--existing --new' });
    } finally {
      if (original === undefined) delete process.env.NODE_OPTIONS;
      else process.env.NODE_OPTIONS = original;
    }
  });

  it('maps files to the owning package by longest dir', () => {
    const selected = [
      { pkg: pkg('a'), scriptArgs: [], scriptEnv: {} },
      {
        pkg: { ...pkg('nested'), dir: path.resolve('/repo/packages/a/nested') },
        scriptArgs: [],
      },
      { pkg: pkg('ab'), scriptArgs: [], scriptEnv: {} },
    ];
    const matchers = buildPackageMatchers(selected);
    expect(
      findPackageOwner(path.resolve('/repo/packages/a/nested/y.ts'), matchers)
        ?.name,
    ).toBe('nested');
    expect(
      findPackageOwner(path.resolve('/repo/packages/abc/x'), matchers),
    ).toBeUndefined();
  });
});

describe('inspectPackageCommandScript', () => {
  const command = ['package', 'lint'];

  it('reports nothing for the bare command and argument-free wrappers', () => {
    expect(
      inspectPackageCommandScript('backstage-cli package lint', command),
    ).toEqual({ args: [], env: {} });
    expect(
      inspectPackageCommandScript('yarn backstage-cli package lint', command),
    ).toEqual({ args: [], env: {} });
    expect(
      inspectPackageCommandScript(
        'cross-env backstage-cli package lint',
        command,
      ),
    ).toEqual({ args: [], env: {} });
    expect(inspectPackageCommandScript(undefined, command)).toBeUndefined();
  });

  it('reports env assignments, extra arguments, and other commands', () => {
    expect(
      inspectPackageCommandScript(
        'cross-env CI=true backstage-cli package lint',
        command,
      ),
    ).toEqual({ args: [], env: { CI: 'true' } });
    expect(
      inspectPackageCommandScript(
        'NODE_OPTIONS=--foo backstage-cli package lint',
        command,
      ),
    ).toEqual({ args: [], env: { NODE_OPTIONS: '--foo' } });
    expect(
      inspectPackageCommandScript(
        'backstage-cli package lint --max-warnings 5',
        command,
      ),
    ).toEqual({ args: ['--max-warnings', '5'], env: {} });
    expect(inspectPackageCommandScript('eslint .', command)).toBeUndefined();
    expect(
      inspectPackageCommandScript('backstage-cli package test', command),
    ).toBeUndefined();
  });
});
