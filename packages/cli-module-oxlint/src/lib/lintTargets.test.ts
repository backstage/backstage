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

import type { PackageLintOptions } from './lintTargets';
import {
  ROOT_ONLY_FLAG_NAMES,
  assertUniformSelection,
  groupDirsByLintOptions,
  lintOptionsFromFlagValues,
  repoHasOxlintConfigs,
  resolveLintOptions,
} from './lintTargets';
import { resolveOxlintConfig } from './oxlint';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  targetPaths: { dir: '/repo/packages/one', rootDir: '/repo' },
}));
jest.mock('@backstage/cli-node', () => ({
  // The real script inspector; only the workspace listing is mocked
  ...jest.requireActual('@backstage/cli-node'),
  PackageGraph: { listTargetPackages: jest.fn() },
}));
jest.mock('./oxlint', () => ({ resolveOxlintConfig: jest.fn() }));
jest.mock('../../config/factory', () => ({
  // The real factory's constants are pure data; only the loaders are mocked
  ...jest.requireActual('../../config/factory'),
  findOxlintConfig: jest.fn(),
  resolvePackageLintOptions: jest.fn(),
  lintOptionsFromConfigFile: jest.fn(),
}));

const { PackageGraph } = require('@backstage/cli-node');
const factory = require('../../config/factory');

const { resolvePackageLintOptions } = factory;

const nested = (typeAware = false): PackageLintOptions => ({
  nestedSafe: true,
  typeAware,
  typeCheck: typeAware,
});

const checkOnly = (typeCheck = true): PackageLintOptions => ({
  nestedSafe: true,
  typeAware: false,
  typeCheck,
});

const strict: PackageLintOptions = {
  denyWarnings: true,
  nestedSafe: true,
  reportUnusedDisableDirectives: 'error',
  respectEslintDisableDirectives: true,
  typeAware: true,
  typeCheck: true,
};

const inline: PackageLintOptions = {
  nestedSafe: false,
  typeAware: true,
  typeCheck: true,
};

beforeEach(() => {
  jest.clearAllMocks();
  resolvePackageLintOptions.mockImplementation((dir: string) => {
    if (dir.endsWith('/packages/plain')) {
      return nested(false);
    }
    if (dir.endsWith('/packages/type-aware')) {
      return nested(true);
    }
    if (dir.endsWith('/packages/check-only')) {
      return checkOnly(true);
    }
    if (dir.endsWith('/packages/strict')) {
      return strict;
    }
    if (dir.endsWith('/packages/inline')) {
      return inline;
    }
    return undefined;
  });
});

describe('lintOptionsFromFlagValues', () => {
  it('maps the known flags', () => {
    expect(lintOptionsFromFlagValues({})).toEqual({});
    expect(lintOptionsFromFlagValues({ fix: true })).toEqual({ fix: true });
    expect(lintOptionsFromFlagValues({ fix: false })).toEqual({});
    expect(lintOptionsFromFlagValues({ fix: true, maxWarnings: 5 })).toEqual({
      fix: true,
      maxWarnings: 5,
    });
  });

  it('rejects unknown flags and wrong value types', () => {
    expect(() => lintOptionsFromFlagValues({ format: 'json' })).toThrow(
      'Unknown "format" flag',
    );
    expect(() => lintOptionsFromFlagValues({ fix: 'yes' })).toThrow(
      'Invalid value for the "fix" flag',
    );
    expect(() => lintOptionsFromFlagValues({ maxWarnings: '5' })).toThrow(
      'Invalid value for the "maxWarnings" flag',
    );
  });
});

describe('ROOT_ONLY_FLAG_NAMES', () => {
  it('stays aligned with the factory option list', () => {
    expect(ROOT_ONLY_FLAG_NAMES).toEqual(
      factory.ROOT_ONLY_OPTIONS.map(
        (entry: readonly [string]) => entry[0],
      ).filter((name: string) => name !== 'respectEslintDisableDirectives'),
    );
  });
});

describe('resolveLintOptions and groupDirsByLintOptions', () => {
  it('partitions the outcomes and groups by the full option set', async () => {
    const dirs = [
      'packages/plain',
      'packages/type-aware',
      'packages/check-only',
      'packages/strict',
      'packages/inline',
      'packages/none',
    ];
    const targets = await resolveLintOptions(dirs);

    // A missing config is a decline of the resolution; a load failure is
    // an error; a loaded config that is not nested-safe declines when the
    // groups are formed
    expect(targets.declined).toEqual([
      { dir: 'packages/none', reason: 'no Oxlint configuration found' },
    ]);
    expect(targets.errors).toEqual([]);
    expect(targets.resolved.has('packages/inline')).toBe(true);

    const { groups, declined } = groupDirsByLintOptions({
      dirs,
      resolved: targets.resolved,
    });

    // --type-check includes the type-aware rules, so check-only joins the
    // type-aware group; the strict package carries more root-only options
    // and forms a group of its own
    expect(groups).toEqual([
      { dirs: ['packages/plain'], typeAware: false, typeCheck: false },
      {
        dirs: ['packages/type-aware', 'packages/check-only'],
        typeAware: true,
        typeCheck: true,
      },
      {
        denyWarnings: true,
        dirs: ['packages/strict'],
        reportUnusedDisableDirectives: 'error',
        typeAware: true,
        typeCheck: true,
      },
    ]);
    expect(declined).toEqual([
      { dir: 'packages/inline', reason: 'not nested-safe' },
    ]);
  });

  it('reports missing configs as declines and load failures as errors', async () => {
    resolvePackageLintOptions.mockImplementation((dir: string) => {
      if (dir.endsWith('/packages/plain')) {
        throw new Error('broken config');
      }
      return undefined;
    });
    const dirs = ['packages/plain', 'packages/none'];

    const targets = await resolveLintOptions(dirs);
    expect(targets.resolved.size).toBe(0);
    expect(targets.declined).toEqual([
      { dir: 'packages/none', reason: 'no Oxlint configuration found' },
    ]);
    expect(targets.errors).toEqual([
      { dir: 'packages/plain', error: expect.any(Error) },
    ]);
  });

  it('declines configs whose file name a root-level run does not discover', () => {
    const resolved = new Map<string, PackageLintOptions>([
      ['packages/wrapper', nested(true)],
      ['packages/legacy', nested(true)],
    ]);
    jest.mocked(factory.findOxlintConfig).mockImplementation((dir: string) => {
      if (dir === '/repo/packages/wrapper') {
        return '/repo/packages/wrapper/oxlint.config.mts';
      }
      if (dir === '/repo/packages/legacy') {
        return '/repo/packages/legacy/.oxlintrc.js';
      }
      return undefined;
    });

    const { groups, declined } = groupDirsByLintOptions({
      dirs: ['packages/wrapper', 'packages/legacy'],
      resolved,
    });

    // Only the JSON and TypeScript names are discovered by a root-level
    // process; a package that keeps its config in a plain JavaScript file
    // runs per package, which passes the config explicitly
    expect(groups).toEqual([
      { dirs: ['packages/wrapper'], typeAware: true, typeCheck: true },
    ]);
    expect(declined).toEqual([
      {
        dir: 'packages/legacy',
        reason:
          'the Oxlint configuration file name ".oxlintrc.js" is not discovered by a root-level run; use oxlint.config.mts',
      },
    ]);
  });

  it('declines configs that set their own max-warnings limit', () => {
    const resolved = new Map<string, PackageLintOptions>([
      ['packages/budget', { ...nested(true), maxWarnings: 7 }],
      ['packages/unlimited', { ...nested(true), maxWarnings: -1 }],
    ]);
    jest.mocked(factory.findOxlintConfig).mockReturnValue(undefined);

    const { groups, declined } = groupDirsByLintOptions({
      dirs: ['packages/budget', 'packages/unlimited'],
      resolved,
    });

    // A root-level process would share one limit across the whole group,
    // so a package with its own budget keeps its per-package run; -1 means
    // no limit and stays batchable
    expect(groups).toEqual([
      { dirs: ['packages/unlimited'], typeAware: true, typeCheck: true },
    ]);
    expect(declined).toEqual([
      {
        dir: 'packages/budget',
        reason: 'the package sets its own max-warnings limit',
      },
    ]);
  });
});

const pkg = (
  name: string,
  lintOptions: PackageLintOptions | Error | undefined,
  lintScript = 'backstage-cli package lint',
) => ({ dir: `packages/${name}`, lintOptions, lintScript, name });

describe('assertUniformSelection', () => {
  it('passes a uniform selection, including yarn-wrapped scripts', () => {
    expect(() =>
      assertUniformSelection({
        packages: [pkg('a', nested()), pkg('b', nested(true))],
      }),
    ).not.toThrow();
    // `repo run` dispatches a yarn-wrapped script per package, so the
    // shared predicate classifies it as plain here too
    expect(() =>
      assertUniformSelection({
        packages: [pkg('a', nested(), 'yarn backstage-cli package lint')],
      }),
    ).not.toThrow();
  });

  it('errors when packages do not lint with Oxlint', () => {
    expect(() =>
      assertUniformSelection({
        packages: [pkg('a', nested()), pkg('b', undefined)],
      }),
    ).toThrow('Use "backstage-cli repo run lint"');
  });

  it('errors on load failures, env assignments, extra args, and non-nested configs', () => {
    expect(() =>
      assertUniformSelection({
        packages: [
          pkg(
            'a',
            new Error(
              'The Oxlint config file x/.oxlintrc.js uses `extends`, which the lint-options resolver does not follow.',
            ),
          ),
        ],
      }),
    ).toThrow('could not be read');
    expect(() =>
      assertUniformSelection({
        packages: [
          pkg('a', nested(), 'NODE_OPTIONS=--foo backstage-cli package lint'),
        ],
      }),
    ).toThrow('set environment variables');
    // A script that runs a different engine gets its own section
    expect(() =>
      assertUniformSelection({
        packages: [pkg('a', nested(), 'eslint .')],
      }),
    ).toThrow('do not run "backstage-cli package lint"');
    expect(() =>
      assertUniformSelection({
        packages: [pkg('a', nested(), 'backstage-cli package lint --fix')],
      }),
    ).toThrow('pass extra arguments');
    expect(() =>
      assertUniformSelection({
        packages: [pkg('a', inline)],
      }),
    ).toThrow('`nested: true`');
  });

  it('truncates long package lists', () => {
    const packages = Array.from({ length: 7 }, (_, i) =>
      pkg(`pkg-${i}`, undefined),
    );
    expect(() => assertUniformSelection({ packages })).toThrow(
      'pkg-0, pkg-1, pkg-2, pkg-3, pkg-4 (and 2 more)',
    );
  });
});

describe('repoHasOxlintConfigs', () => {
  it('is true when any target package has an Oxlint config', async () => {
    jest.mocked(PackageGraph.listTargetPackages).mockResolvedValue([
      { dir: '/repo/packages/a', packageJson: {} },
      { dir: '/repo/packages/b', packageJson: {} },
    ]);
    jest
      .mocked(resolveOxlintConfig)
      .mockImplementation((dir?: string) =>
        dir?.endsWith('/b') ? '/repo/packages/b/.oxlintrc.js' : undefined,
      );

    await expect(repoHasOxlintConfigs()).resolves.toBe(true);
  });

  it('is false without any Oxlint config, and counts ambiguous ones', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([{ dir: '/repo/packages/a', packageJson: {} }]);
    jest.mocked(resolveOxlintConfig).mockReturnValue(undefined);
    await expect(repoHasOxlintConfigs()).resolves.toBe(false);

    jest.mocked(resolveOxlintConfig).mockImplementation(() => {
      throw new Error('ambiguous');
    });
    await expect(repoHasOxlintConfigs()).resolves.toBe(true);
  });
});
