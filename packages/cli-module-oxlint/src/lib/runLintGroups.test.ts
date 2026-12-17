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

import { ExitCodeError } from '@backstage/cli-common';
import type { LintGroup } from './lintTargets';
import { executeLintGroups, runRepoLintBatch } from './runLintGroups';
import { executeOxlint } from './executeOxlint';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  targetPaths: { dir: '/repo/packages/one', rootDir: '/repo' },
}));
jest.mock('./executeOxlint', () => ({ executeOxlint: jest.fn() }));
jest.mock('../../config/factory', () => ({
  // The real factory's constants are pure data; only the loaders are mocked
  ...jest.requireActual('../../config/factory'),
  resolvePackageLintOptions: jest.fn(),
  lintOptionsFromConfigFile: jest.fn(),
}));

const { resolvePackageLintOptions } = require('../../config/factory');

const executeOxlintMock = jest.mocked(executeOxlint);

const nested = (typeAware = false) => ({
  nestedSafe: true,
  typeAware,
  typeCheck: typeAware,
});

const strict = {
  denyWarnings: true,
  nestedSafe: true,
  reportUnusedDisableDirectives: 'error',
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
    if (dir.endsWith('/packages/strict')) {
      return strict;
    }
    return undefined;
  });
  executeOxlintMock.mockResolvedValue();
});

describe('runRepoLintBatch', () => {
  it('runs one root process per flag group and declines the rest', async () => {
    const declined = await runRepoLintBatch({
      command: 'repo run lint',
      dirs: ['packages/plain', 'packages/type-aware'],
      flagValues: { fix: true },
      signal: new AbortController().signal,
    });

    expect(declined).toEqual([]);
    expect(executeOxlintMock).toHaveBeenCalledTimes(2);
    expect(executeOxlintMock.mock.calls[0][0]).toEqual({
      command: 'repo run lint',
      cwd: '/repo',
      fix: true,
      nestedConfig: true,
      signal: expect.any(AbortSignal),
      targets: [{ configDir: '/repo', directories: ['packages/plain'] }],
      typeAware: false,
      typeCheck: false,
    });
    expect(executeOxlintMock.mock.calls[1][0]).toMatchObject({
      targets: [{ directories: ['packages/type-aware'] }],
      typeAware: true,
      typeCheck: true,
    });
  });

  it('passes the group options as flags and runs remaining groups on failure', async () => {
    executeOxlintMock.mockImplementation(async options => {
      // A real await, so the async mock shape matches what it stands in for
      await Promise.resolve();
      if (!options.typeAware) {
        throw new ExitCodeError(2, 'lint failed');
      }
    });

    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups: [
          { dirs: ['packages/plain'], typeAware: false, typeCheck: false },
          {
            denyWarnings: true,
            dirs: ['packages/strict'],
            reportUnusedDisableDirectives: 'error',
            typeAware: true,
            typeCheck: true,
          },
        ],
        lintOptions: {},
      }),
    ).rejects.toThrow(ExitCodeError);

    expect(executeOxlintMock).toHaveBeenCalledTimes(2);
    expect(executeOxlintMock.mock.calls[1][0]).toMatchObject({
      denyWarnings: true,
      reportUnusedDisableDirectives: 'error',
    });
  });

  it('declines packages that set their own max-warnings limit', async () => {
    resolvePackageLintOptions.mockImplementation((dir: string) => {
      if (dir.endsWith('/plain')) {
        return { ...nested(false), maxWarnings: 7 };
      }
      return nested(true);
    });

    // The package keeps its per-package budget instead of sharing one
    // limit with the whole group
    const declined = await runRepoLintBatch({
      command: 'repo run lint',
      dirs: ['packages/plain', 'packages/type-aware'],
      flagValues: {},
      signal: new AbortController().signal,
    });
    expect(declined).toEqual(['packages/plain']);
    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
    expect(executeOxlintMock.mock.calls[0][0]).toMatchObject({
      targets: [{ directories: ['packages/type-aware'] }],
    });
  });

  it('enforces a run-level max-warnings across the groups', async () => {
    executeOxlintMock.mockImplementation(
      async (options: { onStdout?: (data: string) => void }) => {
        await Promise.resolve();
        options.onStdout?.('Found 0 warnings and 0 errors.\n');
      },
    );

    await runRepoLintBatch({
      command: 'repo run lint',
      dirs: ['packages/plain'],
      flagValues: { maxWarnings: 10 },
      signal: new AbortController().signal,
    });
    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
    expect(executeOxlintMock.mock.calls[0][0]).not.toHaveProperty(
      'maxWarnings',
    );
  });

  it('returns the declined directories when the batch fails, and throws after', async () => {
    resolvePackageLintOptions.mockImplementation((dir: string) => {
      if (dir.endsWith('/plain')) {
        return { ...nested(false), maxWarnings: 7 };
      }
      return nested(true);
    });
    executeOxlintMock.mockImplementation(async () => {
      await Promise.resolve();
      throw new ExitCodeError(1, 'lint failed');
    });

    // The run target dispatches the declined directories per package first,
    // and this error — which carries them — fails the run afterwards
    let failure: unknown;
    try {
      await runRepoLintBatch({
        command: 'repo run lint',
        dirs: ['packages/plain', 'packages/type-aware'],
        flagValues: {},
        signal: new AbortController().signal,
      });
    } catch (error) {
      failure = error;
    }

    expect(failure).toBeInstanceOf(ExitCodeError);
    expect(failure).toHaveProperty('declined', ['packages/plain']);
    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
  });

  it('skips the remaining groups once the run is aborted', async () => {
    const abort = new AbortController();
    executeOxlintMock.mockImplementation(() => {
      abort.abort();
      throw new Error('Oxlint was killed by SIGTERM');
    });

    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups: [
          { dirs: ['packages/plain'], typeAware: false, typeCheck: false },
          { dirs: ['packages/type-aware'], typeAware: true, typeCheck: true },
        ],
        lintOptions: {},
        signal: abort.signal,
      }),
    ).rejects.toThrow('killed');
    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
  });

  it('passes the abort signal without --max-warnings', async () => {
    const { signal } = new AbortController();

    await runRepoLintBatch({
      command: 'repo run lint',
      dirs: ['packages/plain'],
      flagValues: {},
      signal,
    });

    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
    expect(executeOxlintMock.mock.calls[0][0]).toMatchObject({ signal });
    expect(executeOxlintMock.mock.calls[0][0]).not.toHaveProperty('format');
  });

  it('declines packages whose config cannot be loaded', async () => {
    resolvePackageLintOptions.mockRejectedValue(new Error('broken config'));

    const declined = await runRepoLintBatch({
      command: 'repo run lint',
      dirs: ['packages/plain'],
      flagValues: {},
      signal: new AbortController().signal,
    });

    expect(declined).toEqual(['packages/plain']);
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('validates the flag values even when every package is declined', async () => {
    resolvePackageLintOptions.mockResolvedValue(undefined);

    await expect(
      runRepoLintBatch({
        command: 'repo run lint',
        dirs: ['packages/plain'],
        flagValues: { format: 'json' },
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow('Unknown "format" flag');

    expect(executeOxlintMock).not.toHaveBeenCalled();
  });
});

describe('executeLintGroups', () => {
  const groups: LintGroup[] = [
    { dirs: ['packages/plain'], typeAware: false, typeCheck: false },
    { dirs: ['packages/type-aware'], typeAware: true, typeCheck: true },
  ];

  it('enforces --max-warnings across all groups', async () => {
    executeOxlintMock.mockImplementation(
      async (options: { onStdout?: (data: string) => void }) => {
        await Promise.resolve();
        options.onStdout?.('Found 2 warnings and 0 errors.\n');
      },
    );

    // Each group is under the limit on its own, the sum is over it
    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups,
        lintOptions: { maxWarnings: 3 },
      }),
    ).rejects.toThrow(ExitCodeError);
    expect(executeOxlintMock).toHaveBeenCalledTimes(2);

    // The same counts with a higher limit pass
    executeOxlintMock.mockClear();
    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups,
        lintOptions: { maxWarnings: 4 },
      }),
    ).resolves.toBeUndefined();
    expect(executeOxlintMock).toHaveBeenCalledTimes(2);
  });

  it('fails loudly when the warning count cannot be read from the output', async () => {
    // Real Oxlint output with diagnostics but a reworded summary
    executeOxlintMock.mockImplementation(
      async (options: { onStdout?: (data: string) => void }) => {
        await Promise.resolve();
        options.onStdout?.(
          'src/index.ts:1:1: warning eslint(no-console): Unexpected console statement\n\n  × 1 warning\n',
        );
      },
    );

    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups,
        lintOptions: { maxWarnings: 3 },
      }),
    ).rejects.toThrow('could not count the warnings');

    // The unreadable group did not stop the second one from running
    expect(executeOxlintMock).toHaveBeenCalledTimes(2);

    // Empty output counts as a failure too, not as zero warnings
    executeOxlintMock.mockClear();
    executeOxlintMock.mockResolvedValue();
    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups: [groups[0]],
        lintOptions: { maxWarnings: 3 },
      }),
    ).rejects.toThrow('could not count the warnings');
  });

  it('keeps a real exit code over the count check', async () => {
    // The group fails with an exit code and prints no summary: the exit
    // code wins, the unreadable count does not replace it
    executeOxlintMock.mockRejectedValue(new ExitCodeError(2, 'lint failed'));

    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups: [groups[0]],
        lintOptions: { maxWarnings: 3 },
      }),
    ).rejects.toMatchObject({ code: 2 });
  });

  it('runs remaining groups when a process fails to spawn', async () => {
    executeOxlintMock.mockImplementation(async options => {
      // A real await, so the async mock shape matches what it stands in for
      await Promise.resolve();
      if (!options.typeAware) {
        throw new Error('spawn failed');
      }
    });

    await expect(
      executeLintGroups({
        command: 'repo run lint',
        groups,
        lintOptions: {},
      }),
    ).rejects.toThrow('spawn failed');

    // The spawn failure did not stop the second group from running
    expect(executeOxlintMock).toHaveBeenCalledTimes(2);
  });
});
