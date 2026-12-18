/*
 * Copyright 2021 The Backstage Authors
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

import inquirer from 'inquirer';
import path from 'node:path';
import { Command } from 'commander';
import * as tasks from './lib/tasks';
import createApp from './createApp';
import { findOwnPaths, targetPaths } from '@backstage/cli-common';
import { tmpdir } from 'node:os';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';

jest.mock('./lib/tasks');

const MOCK_TARGET_DIR = '/mock/target-dir';
const MOCK_TARGET_ROOT = '/mock/target-root';
overrideTargetPaths({ dir: MOCK_TARGET_DIR, rootDir: MOCK_TARGET_ROOT });

// By mocking this the filesystem mocks won't mess with reading all of the package.jsons
jest.mock('./lib/versions', () => ({
  packageVersions: { root: '1.0.0' },
}));

const promptMock = jest.spyOn(inquirer, 'prompt');
const checkPathExistsMock = jest.spyOn(tasks, 'checkPathExistsTask');
const templatingMock = jest.spyOn(tasks, 'templatingTask');
const checkAppExistsMock = jest.spyOn(tasks, 'checkAppExistsTask');
const tryInitGitRepositoryMock = jest.spyOn(tasks, 'tryInitGitRepository');
const readGitConfig = jest.spyOn(tasks, 'readGitConfig');
const moveAppMock = jest.spyOn(tasks, 'moveAppTask');
const buildAppMock = jest.spyOn(tasks, 'buildAppTask');
const tryCommandForVersionMock = jest.spyOn(tasks, 'tryCommandForVersion');

describe('command entrypoint', () => {
  const mockDir = createMockDirectory({ mockOsTmpDir: true });

  beforeEach(() => {
    promptMock.mockResolvedValueOnce({
      name: 'MyApp',
      dbType: 'PostgreSQL',
    });
    readGitConfig.mockResolvedValue({
      defaultBranch: 'git-default-branch',
    });
    tryCommandForVersionMock.mockResolvedValue({
      version: '1.2.3',
      error: undefined,
    });
  });

  afterEach(() => {
    mockDir.clear();
    jest.resetAllMocks();
  });

  it('should call expected tasks with no `--path` option', async () => {
    const cmd = {} as unknown as Command;
    await createApp(cmd);
    expect(checkAppExistsMock).toHaveBeenCalled();
    expect(tryInitGitRepositoryMock).toHaveBeenCalled();
    expect(templatingMock).toHaveBeenCalled();
    expect(templatingMock.mock.lastCall?.[0]).toEqual(
      findOwnPaths(__dirname).resolve('templates/default-app'),
    );
    expect(templatingMock.mock.lastCall?.[1]).toContain(
      path.join(tmpdir(), 'MyApp'),
    );
    expect(moveAppMock).toHaveBeenCalled();
    expect(buildAppMock).toHaveBeenCalled();
  });

  it('should call expected tasks with `--path` option', async () => {
    const cmd = { path: 'myDirectory' } as unknown as Command;
    await createApp(cmd);
    expect(checkPathExistsMock).toHaveBeenCalled();
    expect(tryInitGitRepositoryMock).toHaveBeenCalled();
    expect(templatingMock).toHaveBeenCalled();
    expect(templatingMock.mock.lastCall?.[0]).toEqual(
      findOwnPaths(__dirname).resolve('templates/default-app'),
    );
    expect(templatingMock.mock.lastCall?.[1]).toEqual('myDirectory');
    expect(buildAppMock).toHaveBeenCalled();
  });

  it('should call expected tasks when `--legacy` is supplied', async () => {
    const cmd = { legacy: true } as unknown as Command;
    await createApp(cmd);
    expect(tasks.Task.log).toHaveBeenCalledWith(
      expect.stringContaining('The old frontend system is deprecated'),
    );
    expect(checkAppExistsMock).toHaveBeenCalled();
    expect(tryInitGitRepositoryMock).toHaveBeenCalled();
    expect(templatingMock).toHaveBeenCalled();
    expect(templatingMock.mock.lastCall?.[0]).toEqual(
      findOwnPaths(__dirname).resolve('templates/legacy-app'),
    );
    expect(templatingMock.mock.lastCall?.[1]).toContain(
      path.join(tmpdir(), 'MyApp'),
    );
    expect(moveAppMock).toHaveBeenCalled();
    expect(buildAppMock).toHaveBeenCalled();
  });

  it('should call expected tasks with relative `--template-path` option', async () => {
    const cmd = {
      path: 'myDirectory',
      templatePath: 'templateDirectory',
    } as unknown as Command;
    await createApp(cmd);
    expect(checkPathExistsMock).toHaveBeenCalled();
    expect(tryInitGitRepositoryMock).toHaveBeenCalled();
    expect(templatingMock).toHaveBeenCalled();
    expect(templatingMock.mock.lastCall?.[0]).toEqual(
      targetPaths.resolve('templateDirectory'),
    );
    expect(templatingMock.mock.lastCall?.[1]).toEqual('myDirectory');
    expect(buildAppMock).toHaveBeenCalled();
  });

  it('should call expected tasks with absolute `--template-path` option', async () => {
    const cmd = {
      path: 'myDirectory',
      templatePath: path.resolve('somewhere', 'templateDirectory'),
    } as unknown as Command;
    await createApp(cmd);
    expect(checkPathExistsMock).toHaveBeenCalled();
    expect(tryInitGitRepositoryMock).toHaveBeenCalled();
    expect(templatingMock).toHaveBeenCalled();
    expect(templatingMock.mock.lastCall?.[0]).toEqual(
      path.resolve('somewhere', 'templateDirectory'),
    );
    expect(templatingMock.mock.lastCall?.[1]).toEqual('myDirectory');
    expect(buildAppMock).toHaveBeenCalled();
  });

  it('should not call `buildAppTask()` when `--skip-install` is supplied', async () => {
    const cmd = { skipInstall: true } as unknown as Command;
    await createApp(cmd);
    expect(buildAppMock).not.toHaveBeenCalled();
  });

  it('should not call `initGitRepository()` when `gitConfig` is undefined', async () => {
    const cmd = {} as unknown as Command;
    readGitConfig.mockResolvedValue(undefined);
    await createApp(cmd);
    expect(tryInitGitRepositoryMock).not.toHaveBeenCalled();
  });

  it('should exit when yarn is not available', async () => {
    tryCommandForVersionMock.mockImplementation(async (command: string) => {
      if (command === 'yarn -v') {
        return { version: 'N/A', error: 'Command not found: yarn' };
      }
      return { version: '3.12.4', error: undefined };
    });
    jest.spyOn(tasks.Task, 'exit').mockImplementation(() => {
      throw new Error('exit');
    });
    const cmd = {} as unknown as Command;
    await expect(createApp(cmd)).rejects.toThrow('exit');
    expect(templatingMock).not.toHaveBeenCalled();
  });

  it('should continue when python is not available', async () => {
    tryCommandForVersionMock.mockImplementation(async (command: string) => {
      if (command.startsWith('python')) {
        return { version: 'N/A', error: 'Command not found: python' };
      }
      return { version: '4.6.0', error: undefined };
    });
    const cmd = {} as unknown as Command;
    await createApp(cmd);
    expect(templatingMock).toHaveBeenCalled();
  });

  it('should fall back to python when python3 is not available', async () => {
    tryCommandForVersionMock.mockImplementation(async (command: string) => {
      if (command === 'python3 --version') {
        return { version: 'N/A', error: 'Command not found: python3' };
      }
      if (command === 'python --version') {
        return { version: 'Python 3.12.4', error: undefined };
      }
      return { version: '4.6.0', error: undefined };
    });
    const cmd = {} as unknown as Command;
    await createApp(cmd);
    expect(tryCommandForVersionMock).toHaveBeenCalledWith('python --version');
    expect(templatingMock).toHaveBeenCalled();
  });

  it('should exit when Node version is an odd number', async () => {
    const originalVersion = process.versions.node;
    Object.defineProperty(process.versions, 'node', {
      value: '25.1.0',
      configurable: true,
    });
    try {
      jest.spyOn(tasks.Task, 'exit').mockImplementation(() => {
        throw new Error('exit');
      });
      const cmd = {} as unknown as Command;
      await expect(createApp(cmd)).rejects.toThrow('exit');
      expect(templatingMock).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(process.versions, 'node', {
        value: originalVersion,
        configurable: true,
      });
    }
  });

  it('should exit when Node version is too old', async () => {
    const originalVersion = process.versions.node;
    Object.defineProperty(process.versions, 'node', {
      value: '22.0.0',
      configurable: true,
    });
    try {
      jest.spyOn(tasks.Task, 'exit').mockImplementation(() => {
        throw new Error('exit');
      });
      const cmd = {} as unknown as Command;
      await expect(createApp(cmd)).rejects.toThrow('exit');
      expect(templatingMock).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(process.versions, 'node', {
        value: originalVersion,
        configurable: true,
      });
    }
  });

  it('should exit when Node version is below the minimum of a supported major', async () => {
    const originalVersion = process.versions.node;
    Object.defineProperty(process.versions, 'node', {
      value: '24.14.1',
      configurable: true,
    });
    try {
      jest.spyOn(tasks.Task, 'exit').mockImplementation(() => {
        throw new Error('exit');
      });
      const cmd = {} as unknown as Command;
      await expect(createApp(cmd)).rejects.toThrow('exit');
      expect(templatingMock).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(process.versions, 'node', {
        value: originalVersion,
        configurable: true,
      });
    }
  });

  it.each(['24.15.0', '26.13.0'])(
    'should accept the minimum Node version %s',
    async version => {
      const originalVersion = process.versions.node;
      Object.defineProperty(process.versions, 'node', {
        value: version,
        configurable: true,
      });
      try {
        const cmd = {} as unknown as Command;
        await createApp(cmd);
        expect(templatingMock).toHaveBeenCalled();
      } finally {
        Object.defineProperty(process.versions, 'node', {
          value: originalVersion,
          configurable: true,
        });
      }
    },
  );

  it('should exit when Node version is too new', async () => {
    const originalVersion = process.versions.node;
    Object.defineProperty(process.versions, 'node', {
      value: '28.0.0',
      configurable: true,
    });
    try {
      jest.spyOn(tasks.Task, 'exit').mockImplementation(() => {
        throw new Error('exit');
      });
      const cmd = {} as unknown as Command;
      await expect(createApp(cmd)).rejects.toThrow('exit');
      expect(templatingMock).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(process.versions, 'node', {
        value: originalVersion,
        configurable: true,
      });
    }
  });
});
