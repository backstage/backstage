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

import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { targetPaths } from '@backstage/cli-common';

// Typed by the factory's declarations next to its source
const { findOxlintConfig } = require('../../config/factory');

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
 * Walks up from `startDir` looking for a native Oxlint config file. Stops at
 * the workspace root and rejects ambiguous configs in the same directory.
 *
 * The walk itself lives in the factory, so that every consumer shares the
 * same names, precedence and stopping rule.
 *
 * @param startDir - Directory to start searching from
 * @returns The absolute path to the nearest config file, or undefined
 */
export function resolveOxlintConfig(
  startDir: string = targetPaths.dir,
): string | undefined {
  // The walk stops at the workspace root: a config above it belongs to an
  // enclosing Backstage installation, not to this repository's packages
  return findOxlintConfig(startDir, {
    rootDir: targetPaths.workspaceRootDir,
  });
}
