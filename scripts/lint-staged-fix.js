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

const { spawnSync } = require('node:child_process');
const { readFileSync, realpathSync } = require('node:fs');
const { join, relative, resolve, sep } = require('node:path');
const { getPackagesSync } = require('@manypkg/get-packages');

// Manypkg reports real paths; staged file paths may still go through
// symlinks, and may point at files that do not exist yet
function real(p) {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

function realFile(p) {
  let current = resolve(p);
  const suffix = [];
  for (;;) {
    try {
      const base = realpathSync(current);
      return suffix.length ? join(base, ...suffix.reverse()) : base;
    } catch {
      suffix.push(current.slice(current.lastIndexOf(sep) + 1));
      const parent = current.slice(0, current.lastIndexOf(sep));
      current = parent || sep;
    }
  }
}

function contains(directory, file) {
  const path = relative(directory, file);
  return path !== '..' && !path.startsWith(`..${sep}`) && !path.startsWith('/');
}

function backstageCli(rootDir) {
  try {
    return require.resolve('@backstage/cli/bin/backstage-cli', {
      paths: [rootDir],
    });
  } catch {
    throw new Error(
      'This script requires @backstage/cli to be installed in the repository',
    );
  }
}

function main(files) {
  if (files.length === 0) {
    return;
  }

  const { root, packages } = getPackagesSync(process.cwd());
  const rootDir = real(root.dir);
  const bin = backstageCli(rootDir);
  const all = [
    ...packages.map(p => ({ ...p, dir: real(p.dir) })),
    {
      dir: rootDir,
      packageJson: JSON.parse(
        readFileSync(join(rootDir, 'package.json'), 'utf8'),
      ),
    },
  ].sort((a, b) => b.dir.length - a.dir.length);

  const groups = new Map();
  for (const file of files) {
    const absolutePath = realFile(file);
    if (!contains(rootDir, absolutePath)) {
      throw new Error(`Staged file is outside the repository: ${file}`);
    }
    // The root is always last in `all` (sorted by dir length, descending)
    // and every path inside it matches, so there is always a package
    const pkg =
      all.find(candidate => contains(candidate.dir, absolutePath)) ??
      all[all.length - 1];
    if (!groups.has(pkg.dir)) {
      groups.set(pkg.dir, new Set());
    }
    // Prefix paths so filenames starting with "-" cannot become lint flags.
    groups
      .get(pkg.dir)
      .add(`./${relative(pkg.dir, absolutePath).split(sep).join('/')}`);
  }

  // Every group runs even if an earlier one fails, so all files get fixed
  let exitCode = 0;
  for (const [dir, paths] of groups) {
    const result = spawnSync(
      process.execPath,
      [bin, 'package', 'lint', '--fix', '--', ...paths],
      { cwd: dir, stdio: 'inherit' },
    );
    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      exitCode = result.status ?? 1;
    }
  }
  process.exitCode = exitCode;
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
