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

import { dirname, join, resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { targetPaths } from '@backstage/cli-common';

const CONFIG_NAMES = [
  '.oxlintrc.js',
  '.oxlintrc.json',
  '.oxlintrc.jsonc',
  'oxlint.config.ts',
  'oxlint.config.mts',
];

export function resolveOxlintBin(): string {
  // Find the binary from oxlint's own manifest instead of guessing at its
  // package layout
  const pkgJsonPath = require.resolve('oxlint/package.json');
  const pkgDir = dirname(pkgJsonPath);
  const manifest: unknown = JSON.parse(readFileSync(pkgJsonPath, 'utf8'));
  const binField =
    typeof manifest === 'object' && manifest !== null
      ? (manifest as { bin?: string | Record<string, string> }).bin
      : undefined;
  const relativeBin =
    typeof binField === 'string' ? binField : binField?.oxlint;

  if (!relativeBin) {
    throw new Error('Could not find the oxlint binary in oxlint package.json');
  }
  const binPath = join(pkgDir, relativeBin);

  if (!existsSync(binPath)) {
    throw new Error(
      `Could not find oxlint binary at ${binPath}. Make sure oxlint is installed.`,
    );
  }

  return binPath;
}

/**
 * Finds the executable for type-aware rules. Oxlint only looks for it in the
 * linted project and in `PATH`, where it's missing unless dependencies are
 * hoisted.
 */
export function resolveTsgolintBin(): string | undefined {
  const extension = process.platform === 'win32' ? '.exe' : '';
  try {
    return require.resolve(
      `@oxlint-tsgolint/${process.platform}-${process.arch}/tsgolint${extension}`,
      { paths: [dirname(require.resolve('oxlint-tsgolint/package.json'))] },
    );
  } catch {
    return undefined;
  }
}

/**
 * Walks up from `startDir` looking for a native Oxlint config file. Stops at
 * the workspace root and rejects ambiguous configs in the same directory.
 *
 * @param startDir - Directory to start searching from
 * @returns The absolute path to the nearest config file, or undefined
 */
function findConfigFiles(dir: string): string[] {
  return CONFIG_NAMES.filter(name => existsSync(join(dir, name)));
}

export function resolveOxlintConfig(
  startDir: string = targetPaths.dir,
): string | undefined {
  const { workspaceRootDir } = targetPaths;
  let dir = resolve(startDir);

  while (true) {
    const matches = findConfigFiles(dir);
    if (matches.length > 1) {
      throw new Error(
        `Multiple Oxlint config files found in ${dir}: ${matches.join(', ')}`,
      );
    }
    if (matches.length === 1) {
      return join(dir, matches[0]);
    }

    // Stop at the workspace root
    if (dir === workspaceRootDir || dir === dirname(dir)) {
      break;
    }

    dir = dirname(dir);
  }

  return undefined;
}
