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

import type { CliCommandContext } from '@backstage/cli-node';

jest.mock('@backstage/cli-node', () => ({
  ...jest.requireActual('@backstage/cli-node'),
  PackageGraph: { listTargetPackages: jest.fn() },
  // The worker function is stringified to run in worker threads, so it's run
  // in this thread instead, restoring the working directory that it overrides
  runWorkerQueueThreads: async ({ items, context, workerFactory }: any) => {
    const { cwd } = process;
    try {
      const worker = await workerFactory(context);
      const results = [];
      for (const item of items) {
        results.push(await worker(item));
      }
      return { results };
    } finally {
      process.cwd = cwd;
    }
  },
}));
jest.mock('@backstage/cli-node/alpha', () => ({
  ...jest.requireActual('@backstage/cli-node/alpha'),
  detectPackageManager: async () => ({
    lockfileName: () => 'yarn.lock',
    loadLockfile: async () => ({
      getDependencyTreeHash: () => 'dependency-tree',
    }),
  }),
}));

import fs from 'node:fs';
import os from 'node:os';
import { join as joinPath } from 'node:path';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { PackageGraph } from '@backstage/cli-node';
import lint from './lint';

function readJson(path: string) {
  return JSON.parse(fs.readFileSync(path, 'utf8'));
}

function writeJson(path: string, value: unknown) {
  fs.writeFileSync(path, JSON.stringify(value));
}

const mockListTargetPackages = jest.mocked(PackageGraph.listTargetPackages);

describe('repo lint', () => {
  const tmpDir = fs.realpathSync(
    fs.mkdtempSync(joinPath(os.tmpdir(), 'backstage-repo-lint-')),
  );

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  // Creates a project with a single package, along with a function that runs
  // `repo lint` with the success cache and tells whether the package was linted
  function createProject(
    files: Record<string, string>,
    rootFiles: Record<string, string> = {},
  ) {
    const rootDir = fs.mkdtempSync(joinPath(tmpDir, 'project-'));
    for (const [name, content] of Object.entries(rootFiles)) {
      fs.writeFileSync(joinPath(rootDir, name), content);
    }
    const pkgDir = joinPath(rootDir, 'packages', 'a');
    fs.mkdirSync(pkgDir, { recursive: true });
    writeJson(joinPath(pkgDir, 'package.json'), {
      name: 'a',
      scripts: { lint: 'backstage-cli package lint' },
      dependencies: { lodash: '^4.0.0' },
    });
    fs.writeFileSync(joinPath(pkgDir, 'index.js'), "module.exports = 'a';\n");
    for (const [name, content] of Object.entries(files)) {
      fs.writeFileSync(joinPath(pkgDir, name), content);
    }

    async function runLint() {
      mockListTargetPackages.mockResolvedValue([
        {
          dir: pkgDir,
          packageJson: readJson(joinPath(pkgDir, 'package.json')),
        } as any,
      ]);
      const restore = overrideTargetPaths(rootDir).restore;
      const logSpy = jest.spyOn(console, 'log').mockImplementation();
      const exitSpy = jest.spyOn(process, 'exit').mockImplementation(code => {
        throw new Error(`Unexpected exit with code ${code}`);
      });
      try {
        await lint({
          args: [
            '--success-cache',
            '--success-cache-dir',
            joinPath(rootDir, 'cache'),
            '--format',
            'json',
          ],
          info: { name: 'lint', usage: 'backstage-cli repo lint' },
        } as unknown as CliCommandContext);
        const output = logSpy.mock.calls.map(args => String(args[0]));
        if (output.includes('Skipped packages/a due to cache hit')) {
          return 'cache hit';
        }
        expect(output).toEqual([
          expect.stringMatching(/^Checked +\d+ files in packages\/a /),
        ]);
        return 'linted';
      } finally {
        restore();
        logSpy.mockRestore();
        exitSpy.mockRestore();
      }
    }

    // Moves the dependencies to devDependencies, which changes the result of
    // rules such as @backstage/no-undeclared-imports
    function moveDependencies() {
      const path = joinPath(pkgDir, 'package.json');
      const { dependencies, ...packageJson } = readJson(path);
      writeJson(path, { ...packageJson, devDependencies: dependencies });
    }

    return { pkgDir, runLint, moveDependencies };
  }

  it('invalidates the success cache when package.json changes', async () => {
    // With flat config, package.json counts as ignored since no config object
    // matches it, but it must still be part of the cache key
    const flat = createProject({
      'eslint.config.js': `module.exports = [
        { rules: { 'no-debugger': 'error' } },
      ];`,
    });
    await expect(flat.runLint()).resolves.toBe('linted');
    await expect(flat.runLint()).resolves.toBe('cache hit');
    flat.moveDependencies();
    await expect(flat.runLint()).resolves.toBe('linted');
    await expect(flat.runLint()).resolves.toBe('cache hit');

    // With .eslintrc, ignored files are left out of the cache key
    const eslintrc = createProject({
      '.eslintrc.json': JSON.stringify({
        root: true,
        ignorePatterns: ['ignored.js'],
        rules: { 'no-debugger': 'error' },
      }),
      'ignored.js': 'debugger;\n',
    });
    await expect(eslintrc.runLint()).resolves.toBe('linted');
    await expect(eslintrc.runLint()).resolves.toBe('cache hit');
    eslintrc.moveDependencies();
    await expect(eslintrc.runLint()).resolves.toBe('linted');
    fs.writeFileSync(joinPath(eslintrc.pkgDir, 'ignored.js'), 'debugger;;\n');
    await expect(eslintrc.runLint()).resolves.toBe('cache hit');
  });

  it('invalidates the success cache when a dotfile is added', async () => {
    const project = createProject({
      'eslint.config.js': `module.exports = [
        { rules: { 'no-debugger': 'error' } },
      ];`,
    });
    await expect(project.runLint()).resolves.toBe('linted');
    await expect(project.runLint()).resolves.toBe('cache hit');

    // Files in .git are left out, as they are never linted
    fs.mkdirSync(joinPath(project.pkgDir, '.git'));
    fs.writeFileSync(joinPath(project.pkgDir, '.git', 'HEAD'), 'ref\n');
    await expect(project.runLint()).resolves.toBe('cache hit');

    fs.writeFileSync(joinPath(project.pkgDir, '.hidden.js'), 'debugger;\n');
    await expect(project.runLint()).rejects.toThrow(
      'Unexpected exit with code 1',
    );
  });

  it('invalidates the success cache when a flat config file in a parent directory changes', async () => {
    // The plugin is serialized by its name only, so only the contents of the
    // config file tell the two implementations apart
    const createConfig = (create: string) => `module.exports = [
      {
        plugins: { local: { rules: { rule: { create: ${create} } } } },
        rules: { 'local/rule': 'error' },
      },
    ];`;
    const project = createProject(
      {},
      { 'eslint.config.js': createConfig('() => ({})') },
    );
    await expect(project.runLint()).resolves.toBe('linted');
    await expect(project.runLint()).resolves.toBe('cache hit');
    fs.writeFileSync(
      joinPath(project.pkgDir, '..', '..', 'eslint.config.js'),
      createConfig(`context => ({
        Program(node) {
          context.report({ node, message: 'Reported' });
        },
      })`),
    );
    // Jest keeps the first version of the config file, so only the cache miss
    // is checked here
    await expect(project.runLint()).resolves.toBe('linted');
    await expect(project.runLint()).resolves.toBe('cache hit');
  });

  it('lints packages without the success cache if their config cannot be serialized', async () => {
    // Flat config can't serialize a parser object without a `meta` object
    const espreePath = require.resolve('espree', {
      paths: [require.resolve('eslint')],
    });
    const project = createProject({
      'eslint.config.js': `const { parse } = require(${JSON.stringify(
        espreePath,
      )});
      module.exports = [
        {
          languageOptions: { parser: { parse } },
          rules: { 'no-debugger': 'error' },
        },
      ];`,
    });
    await expect(project.runLint()).resolves.toBe('linted');
    await expect(project.runLint()).resolves.toBe('linted');
  });
});
