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

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { afterEach, test } from 'node:test';

const dispatcher = path.resolve(import.meta.dirname, 'lint-staged-fix.ts');
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

const real = (p: string) => fs.realpathSync(p);

function writePackage(directory: string, packageJson: Record<string, unknown>) {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(
    path.join(directory, 'package.json'),
    JSON.stringify(packageJson),
  );
}

function createWorkspace() {
  const temporaryDirectory = fs.mkdtempSync(
    path.join(os.tmpdir(), 'staged-lint-'),
  );
  temporaryDirectories.push(temporaryDirectory);
  let root = path.join(temporaryDirectory, '.hidden workspace');
  fs.mkdirSync(root, { recursive: true });
  root = real(root);
  writePackage(root, {
    name: 'root',
    private: true,
    workspaces: ['packages/*', 'packages/*/nested'],
    scripts: { lint: 'do-not-run-repository-wide-lint' },
  });
  // Stub `@backstage/cli/bin/backstage-cli`, logging invocations and
  // mimicking a linter that fixes files when its package asks for it.
  const binDir = path.join(root, 'node_modules', '@backstage', 'cli', 'bin');
  fs.mkdirSync(binDir, { recursive: true });
  fs.writeFileSync(
    path.join(binDir, 'backstage-cli'),
    `const fs = require('node:fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const args = process.argv.slice(2);
const files = args.slice(args.indexOf('--') + 1);
if (pkg.fix) {
  for (const file of files) {
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace("'staged'", "'fixed'"));
  }
}
fs.appendFileSync(process.env.LINT_TRACE, JSON.stringify({ cwd: process.cwd(), args }) + '\\n');
process.exitCode = pkg.fail || 0;
`,
  );
  return real(root);
}

function addPackage(
  root: string,
  directory: string,
  options: Record<string, unknown> = {},
) {
  const dir = path.join(root, 'packages', directory);
  writePackage(dir, { name: directory.replaceAll('/', '-'), ...options });
  return dir;
}

function run(root: string, files: string[]) {
  return spawnSync(process.execPath, [dispatcher, ...files], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, LINT_TRACE: path.join(root, 'trace.jsonl') },
  });
}

function calls(root: string) {
  const trace = path.join(root, 'trace.jsonl');
  return fs.existsSync(trace)
    ? fs
        .readFileSync(trace, 'utf8')
        .trim()
        .split(/\r?\n/)
        .map(line => {
          const entry = JSON.parse(line) as { cwd: string; args: string[] };
          return {
            cwd: entry.cwd,
            args: entry.args.slice(1), // drop the leading 'package' segment
          };
        })
    : [];
}

test('lints every staged file through the owning package lint command', () => {
  const root = createWorkspace();
  const cli = addPackage(root, 'backstage-cli', {
    scripts: { lint: 'backstage-cli package lint' },
  });
  const extra = addPackage(root, 'oxlint', {
    scripts: { lint: 'backstage-cli package lint' },
  });
  const nested = addPackage(root, 'backstage-cli/nested', {
    scripts: { lint: 'backstage-cli package lint' },
  });
  const fallback = addPackage(root, 'fallback'); // no lint script at all
  // Config presence must not select an engine; the CLI dispatches, not us.
  fs.writeFileSync(path.join(cli, '.oxlintrc.js'), 'module.exports = {};');
  fs.writeFileSync(path.join(extra, '.eslintrc.js'), 'module.exports = {};');

  const result = run(root, [
    path.join(cli, 'src/first.ts'),
    "packages/oxlint/src/space & apostrophe's.ts",
    path.join(cli, '-flag.ts'),
    path.join(nested, 'src/nested.ts'),
    path.join(fallback, 'src/fallback.ts'),
    'scripts/root.ts',
    path.join(cli, 'src/first.ts'),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(calls(root), [
    {
      cwd: cli,
      args: ['lint', '--fix', '--', './src/first.ts', './-flag.ts'],
    },
    {
      cwd: extra,
      args: ['lint', '--fix', '--', "./src/space & apostrophe's.ts"],
    },
    {
      cwd: nested,
      args: ['lint', '--fix', '--', './src/nested.ts'],
    },
    {
      cwd: fallback,
      args: ['lint', '--fix', '--', './src/fallback.ts'],
    },
    {
      cwd: root,
      args: ['lint', '--fix', '--', './scripts/root.ts'],
    },
  ]);
});

test('fails closed for invalid paths and propagates lint failures after running every package', () => {
  const root = createWorkspace();
  const first = addPackage(root, 'first', { fail: 7 });
  const second = addPackage(root, 'second');

  assert.equal(run(root, []).status, 0);
  assert.deepEqual(calls(root), []);
  const outside = run(root, [
    path.join(first, 'src/file.ts'),
    path.join(root, '../outside.ts'),
  ]);
  assert.equal(outside.status, 1);
  assert.match(outside.stderr, /outside the repository/);
  assert.deepEqual(calls(root), []);

  const failed = run(root, [
    path.join(first, 'src/file.ts'),
    path.join(second, 'src/file.ts'),
  ]);
  assert.equal(failed.status, 7);
  assert.equal(calls(root).length, 2);
});

function git(root: string, ...args: string[]) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('lint-staged fixes only selected files and preserves partial staging, including failure rollback', () => {
  const root = createWorkspace();
  const pkg = addPackage(root, 'native', { fix: true });
  const staged = path.join(pkg, 'src/staged.ts');
  const unstaged = path.join(pkg, 'src/unstaged.ts');
  fs.mkdirSync(path.dirname(staged));
  fs.writeFileSync(staged, "export const value = 'baseline';\n");
  fs.writeFileSync(unstaged, "export const other = 'baseline';\n");
  const manifestPath = path.join(root, 'package.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<
    string,
    unknown
  >;
  manifest['lint-staged'] = {
    '*.ts': `node "${dispatcher.replaceAll(path.sep, '/')}"`,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));

  git(root, 'init', '--initial-branch=master');
  git(root, 'config', 'core.autocrlf', 'false');
  git(root, 'add', '.');
  git(
    root,
    '-c',
    'commit.gpgsign=false',
    '-c',
    'core.hooksPath=.no-hooks',
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.com',
    'commit',
    '-m',
    'initial',
  );
  fs.writeFileSync(staged, "export const value = 'staged';\n");
  git(root, 'add', 'packages/native/src/staged.ts');
  fs.appendFileSync(staged, '// keep unstaged\n');
  fs.writeFileSync(unstaged, "export const other = 'staged';\n");

  const lintStaged = path.resolve(
    path.dirname(createRequire(import.meta.url).resolve('lint-staged')),
    '../bin/lint-staged.js',
  );
  const runHook = () =>
    spawnSync(process.execPath, [lintStaged], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, LINT_TRACE: path.join(root, 'trace.jsonl') },
    });
  const result = runHook();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(
    git(root, 'show', ':packages/native/src/staged.ts'),
    "export const value = 'fixed';\n",
  );
  assert.equal(
    fs.readFileSync(staged, 'utf8'),
    "export const value = 'fixed';\n// keep unstaged\n",
  );
  assert.equal(
    fs.readFileSync(unstaged, 'utf8'),
    "export const other = 'staged';\n",
  );
  assert.deepEqual(calls(root)[0].args, [
    'lint',
    '--fix',
    '--',
    './src/staged.ts',
  ]);

  writePackage(pkg, {
    name: 'native',
    fail: 7,
  });
  fs.writeFileSync(staged, "export const value = 'staged';\n");
  git(root, 'add', 'packages/native/src/staged.ts');
  fs.appendFileSync(staged, '// keep unstaged\n');
  const failed = runHook();
  assert.notEqual(failed.status, 0);
  assert.equal(
    git(root, 'show', ':packages/native/src/staged.ts'),
    "export const value = 'staged';\n",
  );
  assert.equal(
    fs.readFileSync(staged, 'utf8'),
    "export const value = 'staged';\n// keep unstaged\n",
  );
  assert.equal(
    fs.readFileSync(unstaged, 'utf8'),
    "export const other = 'staged';\n",
  );
});
