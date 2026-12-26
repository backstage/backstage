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
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const rootDir = resolve(__dirname, '../../../..');
const runnerSource = readFileSync(
  join(__dirname, 'fixtures/oxlintDispatcherRunner.ts'),
  'utf8',
);
const fixtureLauncher = readFileSync(
  join(__dirname, 'fixtures/oxlintFixtureBin.ts'),
  'utf8',
);

function createWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), 'oxlint-dispatcher-'));
  const runner = join(dir, 'runner.ts');
  const launcher = join(dir, 'oxlint-fixture.ts');
  writeFileSync(runner, runnerSource);
  writeFileSync(launcher, fixtureLauncher);
  writeFileSync(
    join(dir, 'oxlint.config.mts'),
    "export default { categories: { correctness: 'error' } };",
  );
  return { dir, launcher, runner };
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
    exitCodes?: number[];
    fix?: boolean;
    nested?: boolean;
    typeAware?: boolean;
    typeCheck?: boolean;
    maxWarnings?: number;
    stderr?: string;
    launcher?: string | null;
    abortArg?: string;
    lateArg?: string;
  } = {},
) {
  const result = spawnSync(process.execPath, [workspace.runner, 'lint'], {
    cwd: rootDir,
    encoding: 'utf8',
    env: {
      ...process.env,
      BACKSTAGE_TEST_ROOT: rootDir,
      OXLINT_ABORT_ARG: options.abortArg ?? '',
      OXLINT_BIN: options.launcher ?? workspace.launcher,
      OXLINT_EXIT_CODE_BY: (
        options.targets ?? [
          { configDir: workspace.dir, directories: [workspace.dir] },
        ]
      )
        .flatMap((t, i) => {
          const code = options.exitCodes?.[i] ?? options.exitCode ?? 0;
          return t.directories.map(dir => `${dir}=${code}`);
        })
        .join(';'),
      OXLINT_FIX: String(options.fix ?? false),
      OXLINT_LATE_ARG: options.lateArg ?? '',
      OXLINT_MAX_WARNINGS:
        options.maxWarnings === undefined ? '' : String(options.maxWarnings),
      OXLINT_NESTED: String(options.nested ?? false),
      OXLINT_STDERR: options.stderr ?? '',
      OXLINT_TARGETS: JSON.stringify(
        options.targets ?? [
          { configDir: workspace.dir, directories: [workspace.dir] },
        ],
      ),
      OXLINT_TYPE_AWARE: String(options.typeAware ?? false),
      OXLINT_TYPE_CHECK: String(options.typeCheck ?? false),
    },
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    signal: result.signal,
    status: result.status,
    stderr: result.stderr ?? '',
    stdout: result.stdout ?? '',
  };
}

describe('Oxlint through runCli subprocess', () => {
  it('passes config, directories, fix and max-warnings to Oxlint and streams output', () => {
    const workspace = createWorkspace();
    const target = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    writeFileSync(join(target, 'oxlint.config.mts'), 'export default {};');
    try {
      const result = runDispatcher(workspace, {
        fix: true,
        maxWarnings: 3,
        targets: [{ configDir: target, directories: [target] }],
      });

      expect(result.status).toBe(0);
      expect(result.stdout).toContain('-c');
      expect(result.stdout).toContain(join(target, 'oxlint.config.mts'));
      expect(result.stdout).toContain('--fix');
      expect(result.stdout).toContain('--max-warnings');
      expect(result.stdout).toContain('3');
      expect(result.stdout).toContain(target);
    } finally {
      rmSync(workspace.dir, { force: true, recursive: true });
      rmSync(target, { force: true, recursive: true });
    }
  });

  it('runs without -c and with the type-aware flags in nested mode', () => {
    const workspace = createWorkspace();
    const target = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    try {
      // The workspace root has an oxlint.config.mts that discovery would
      // find; a nested run must not pass it via -c, which would disable
      // Oxlint's nested discovery entirely
      const result = runDispatcher(workspace, {
        nested: true,
        targets: [{ configDir: workspace.dir, directories: [target] }],
        typeAware: true,
        typeCheck: true,
      });

      expect(result.status).toBe(0);
      expect(result.stdout).not.toContain('"-c"');
      expect(result.stdout).not.toContain('oxlint.config.mts');
      expect(result.stdout).toContain('--type-aware');
      expect(result.stdout).toContain('--type-check');
      expect(result.stdout).toContain(target);
    } finally {
      rmSync(workspace.dir, { force: true, recursive: true });
      rmSync(target, { force: true, recursive: true });
    }
  });

  it('propagates the Oxlint exit code as the command failure', () => {
    const workspace = createWorkspace();
    try {
      const result = runDispatcher(workspace, { exitCode: 2 });

      expect(result.status).toBe(2);
      expect(result.stdout).toContain('fixture');
    } finally {
      rmSync(workspace.dir, { force: true, recursive: true });
    }
  });

  it('runs every target when one fails and keeps the first failure in target order', () => {
    const workspace = createWorkspace();
    const first = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    const second = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    for (const dir of [first, second]) {
      writeFileSync(join(dir, 'oxlint.config.mts'), 'export default {};');
    }
    try {
      const targets = [
        { configDir: first, directories: [first] },
        { configDir: second, directories: [second] },
      ];
      // The first target exits nonzero, the second passes
      const failingFirst = runDispatcher(workspace, {
        exitCodes: [1, 0],
        targets,
      });
      expect(failingFirst.status).toBe(1);
      expect(failingFirst.stdout).toContain(first);
      expect(failingFirst.stdout).toContain(second);

      // The second target exits nonzero, the first passes
      const failingSecond = runDispatcher(workspace, {
        exitCodes: [0, 2],
        targets,
      });
      expect(failingSecond.status).toBe(2);
      expect(failingSecond.stdout).toContain(first);
      expect(failingSecond.stdout).toContain(second);
    } finally {
      rmSync(workspace.dir, { force: true, recursive: true });
      rmSync(first, { force: true, recursive: true });
      rmSync(second, { force: true, recursive: true });
    }
  });

  it('fails the command when a target crashes without cutting reports short', () => {
    const workspace = createWorkspace();
    const first = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    const second = mkdtempSync(join(tmpdir(), 'oxlint-target-'));
    for (const dir of [first, second]) {
      writeFileSync(join(dir, 'oxlint.config.mts'), 'export default {};');
    }
    try {
      // The fixture aborts itself for the first target, and the second
      // target holds its report back so only a dispatcher that waits for
      // every target to settle captures it; the command still fails
      const result = runDispatcher(workspace, {
        abortArg: first,
        lateArg: second,
        targets: [
          { configDir: first, directories: [first] },
          { configDir: second, directories: [second] },
        ],
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('SIGABRT');
      expect(result.stdout).toContain(`late report for ${second}`);
    } finally {
      rmSync(workspace.dir, { force: true, recursive: true });
      rmSync(first, { force: true, recursive: true });
      rmSync(second, { force: true, recursive: true });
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
      rmSync(workspace.dir, { force: true, recursive: true });
      rmSync(unconfigured, { force: true, recursive: true });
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
      rmSync(workspace.dir, { force: true, recursive: true });
      rmSync(root, { force: true, recursive: true });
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
      rmSync(workspace.dir, { force: true, recursive: true });
    }
  });
});
