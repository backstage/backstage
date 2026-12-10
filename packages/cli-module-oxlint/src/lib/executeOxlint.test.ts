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

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const rootDir = resolve(__dirname, '../../../..');
const runnerSource = `
const path = require('node:path');
const root = process.env.BACKSTAGE_TEST_ROOT;
require(path.join(root, 'packages/cli/config/nodeTransform.cjs'));
if (process.env.OXLINT_NODE_PATH) process.execPath = process.env.OXLINT_NODE_PATH;
const { createCliModule } = require(path.join(root, 'packages/cli-node/src/cli-module/createCliModule.ts'));
const { runCli } = require(path.join(root, 'packages/cli-node/src/cli-module/runCli.ts'));
const { executeOxlint } = require(path.join(root, 'packages/cli-module-oxlint/src/lib/executeOxlint.ts'));
const cliPlugin = createCliModule({
  packageJson: { name: '@backstage/oxlint-dispatcher-test' },
  init: async registry => registry.addCommand({
    path: ['lint'],
    description: 'Run Oxlint fixture',
    execute: async () => executeOxlint({
      targets: JSON.parse(process.env.OXLINT_TARGETS),
      cwd: root,
      command: 'lint',
      fix: process.env.OXLINT_FIX === 'true',
      maxWarnings:
        process.env.OXLINT_MAX_WARNINGS === undefined ||
        process.env.OXLINT_MAX_WARNINGS === ''
          ? undefined
          : Number(process.env.OXLINT_MAX_WARNINGS),
      oxlintBin: process.env.OXLINT_BIN || undefined,
    }),
  }),
});
runCli({ modules: [cliPlugin], name: 'oxlint-test-cli' });
`;
const fixtureLauncher = `
const args = process.argv.slice(2);
process.stdout.write('fixture ' + JSON.stringify(args) + '\\n');
if (process.env.OXLINT_STDERR) process.stderr.write(process.env.OXLINT_STDERR);
process.exitCode = Number(process.env.OXLINT_EXIT_CODE || 0);
`;

function createWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'oxlint-dispatcher-'));
  const runner = join(dir, 'runner.cjs');
  const launcher = join(dir, 'oxlint-fixture.cjs');
  writeFileSync(runner, runnerSource);
  writeFileSync(launcher, fixtureLauncher);
  writeFileSync(
    join(dir, 'oxlint.config.mts'),
    "export default { categories: { correctness: 'error' } };",
  );
  return { dir, runner, launcher };
}

function runDispatcher(
  workspace: ReturnType<typeof createWorkspace>,
  options: {
    targets?: {
      configDir: string;
      directories: string[];
      maxWarnings?: number;
    }[];
    exitCode?: number;
    fix?: boolean;
    maxWarnings?: number;
    stderr?: string;
    launcher?: string | null;
  } = {},
) {
  const result = spawnSync(process.execPath, [workspace.runner, 'lint'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      BACKSTAGE_TEST_ROOT: rootDir,
      OXLINT_TARGETS: JSON.stringify(
        options.targets ?? [
          { configDir: workspace.dir, directories: [workspace.dir] },
        ],
      ),
      OXLINT_BIN: options.launcher ?? workspace.launcher,
      OXLINT_EXIT_CODE: String(options.exitCode ?? 0),
      OXLINT_FIX: String(options.fix ?? false),
      OXLINT_MAX_WARNINGS:
        options.maxWarnings === undefined ? '' : String(options.maxWarnings),
      OXLINT_STDERR: options.stderr ?? '',
      OXLINT_NODE_PATH: '',
    },
  });
  return {
    status: result.status,
    signal: result.signal,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

describe('Oxlint through runCli subprocess', () => {
  it('passes config, directories, fix and max-warnings to Oxlint and streams output', () => {
    const workspace = createWorkspace();
    const target = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    writeFileSync(join(target, 'oxlint.config.mts'), 'export default {};');
    try {
      const result = runDispatcher(workspace, {
        targets: [{ configDir: target, directories: [target] }],
        fix: true,
        maxWarnings: 3,
      });

      expect(result.status).toBe(0);
      expect(result.stdout).toContain('-c');
      expect(result.stdout).toContain(join(target, 'oxlint.config.mts'));
      expect(result.stdout).toContain('--fix');
      expect(result.stdout).toContain('--max-warnings');
      expect(result.stdout).toContain('3');
      expect(result.stdout).toContain(target);
    } finally {
      rmSync(workspace.dir, { recursive: true, force: true });
      rmSync(target, { recursive: true, force: true });
    }
  });

  it('propagates the Oxlint exit code as the command failure', () => {
    const workspace = createWorkspace();
    try {
      const result = runDispatcher(workspace, { exitCode: 2 });

      expect(result.status).toBe(2);
      expect(result.stdout).toContain('fixture');
    } finally {
      rmSync(workspace.dir, { recursive: true, force: true });
    }
  });

  it('does not run Oxlint and fails before spawning when a target has no config', () => {
    const workspace = createWorkspace();
    const unconfigured = mkdtempSync(join(tmpdir(), 'oxlint-unconfigured-'));
    try {
      const result = runDispatcher(workspace, {
        targets: [{ configDir: unconfigured, directories: [unconfigured] }],
      });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        `No Oxlint config file found for 1 target(s): ${unconfigured}`,
      );
      expect(result.stdout).toBe('');
    } finally {
      rmSync(workspace.dir, { recursive: true, force: true });
      rmSync(unconfigured, { recursive: true, force: true });
    }
  });

  it('caps the unconfigured target list in the error message', () => {
    const workspace = createWorkspace();
    const root = mkdtempSync(join(tmpdir(), 'oxlint-unconfigured-many-'));
    try {
      const dirs = Array.from({ length: 6 }, (_, index) =>
        join(root, `pkg-${index}`),
      );
      for (const dir of dirs) {
        mkdirSync(dir, { recursive: true });
      }
      const result = runDispatcher(workspace, {
        targets: dirs.map(dir => ({ configDir: dir, directories: [dir] })),
      });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        'No Oxlint config file found for 6 target(s):',
      );
      expect(result.stderr).toContain('(and 1 more)');
      expect(result.stderr).not.toContain('pkg-5');
    } finally {
      rmSync(workspace.dir, { recursive: true, force: true });
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('runs the real Oxlint binary with the package config and exits nonzero for findings', () => {
    const workspace = createWorkspace();
    const source = join(workspace.dir, 'input.js');
    writeFileSync(source, 'debugger;\n');
    try {
      // An empty OXLINT_BIN falls back to the real binary via resolveOxlintBin.
      const result = runDispatcher(workspace, { launcher: '' });

      expect(result.status).toBe(1);
    } finally {
      rmSync(workspace.dir, { recursive: true, force: true });
    }
  });
});
