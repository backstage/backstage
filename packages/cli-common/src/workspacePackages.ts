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

/**
 * Workspace discovery without a monorepo tool, for cases where a lockfile
 * is not guaranteed to be present.
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { globSync } from 'tinyglobby';

/**
 * Returns the names of the root package and all workspace packages declared
 * in the root `package.json` `workspaces` field, or in a `pnpm-workspace.yaml`
 * file. Supports yarn, npm, bun, and pnpm style workspaces, without
 * requiring a lockfile to be present.
 *
 * Throws when a workspace configuration is found but no packages can be
 * discovered, or when Rush workspaces (`rush.json`) are used; Rush is not
 * supported by this discovery and requires a lockfile for detection.
 *
 * @public
 */
export function getWorkspacePackageNames(dir: string): string[] {
  const names = new Set<string>();

  const rootPackage = readJsonFile(path.join(dir, 'package.json'));
  if (rootPackage?.name && typeof rootPackage.name === 'string') {
    names.add(rootPackage.name);
  }

  if (existsSync(path.join(dir, 'rush.json'))) {
    throw new Error(
      'Rush workspaces are not supported without a lockfile. ' +
        'Copy the lockfile (for example common/config/rush/pnpm-lock.yaml) along with the workspace.',
    );
  }

  const workspaceGlobs = getWorkspaceGlobs(dir, rootPackage);
  if (workspaceGlobs.length === 0) {
    return [...names];
  }

  const globs = globSync(workspaceGlobs, {
    cwd: dir,
    onlyDirectories: true,
    ignore: ['**/node_modules'],
    expandDirectories: false,
  });
  for (const relativeDir of globs.sort()) {
    const pkg = readJsonFile(path.join(dir, relativeDir, 'package.json'));
    if (pkg?.name && typeof pkg.name === 'string') {
      names.add(pkg.name);
    }
  }
  return [...names];
}

function getWorkspaceGlobs(
  dir: string,
  rootPackage: Record<string, unknown> | undefined,
): string[] {
  const raw = rootPackage?.workspaces;
  if (Array.isArray(raw)) {
    return raw.filter((entry): entry is string => typeof entry === 'string');
  }
  if (raw && typeof raw === 'object' && Array.isArray((raw as any).packages)) {
    return (raw as any).packages.filter(
      (entry: unknown): entry is string => typeof entry === 'string',
    );
  }
  const pnpmWorkspace = readFileOrUndefined(
    path.join(dir, 'pnpm-workspace.yaml'),
  );
  if (pnpmWorkspace) {
    return parsePnpmWorkspace(pnpmWorkspace);
  }
  return [];
}

function readJsonFile(filePath: string): Record<string, unknown> | undefined {
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function readFileOrUndefined(filePath: string): string | undefined {
  try {
    return readFileSync(filePath, 'utf8');
  } catch {
    return undefined;
  }
}

function parsePnpmWorkspace(yaml: string): string[] {
  const globs: string[] = [];
  let inPackages = false;
  for (const line of yaml.split('\n')) {
    const trimmed = line.trim();
    if (/^packages\s*:/.test(trimmed)) {
      inPackages = true;
      continue;
    }
    if (!inPackages) {
      continue;
    }
    const match = trimmed.match(/^-\s*['"]?([^'"\s#]+)['"]?\s*(#.*)?$/);
    if (match) {
      globs.push(match[1]);
      continue;
    }
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    // Any other key or a non-list value ends the packages section
    break;
  }
  return globs;
}
