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
import { parse as parseYaml } from 'yaml';
import { parse as parseJsonc, type ParseError } from 'jsonc-parser';

/**
 * Returns the names of the root package and all workspace packages declared
 * in the root `package.json` `workspaces` field, in a `pnpm-workspace.yaml`
 * file, or in a `rush.json` file. Supports yarn, npm, bun, pnpm and Rush
 * workspaces, without requiring a lockfile to be present.
 *
 * If `dir` is nested inside a workspace, the enclosing workspace root is
 * resolved by walking upwards, so running from a package directory or any
 * subdirectory returns the full workspace. A standalone package without an
 * enclosing workspace returns just its own name. Discovery prefers
 * `pnpm-workspace.yaml` when present, then the root `package.json`
 * `workspaces` field, then `lerna.json` (default `packages/*`), and a
 * `rush.json` project list. Throws when a non-empty workspace
 * configuration yields no discoverable named packages, and when a
 * configuration or manifest file exists but cannot be read.
 *
 * @public
 */
export function getWorkspacePackageNames(dir: string): string[] {
  const { workspaceRoot, nearestPackageDir } = findEnclosing(dir);
  const rootDir = workspaceRoot ?? nearestPackageDir ?? dir;

  const names = new Set<string>();

  const rootPackage = readJsonFile(path.join(rootDir, 'package.json'));
  if (rootPackage?.name && typeof rootPackage.name === 'string') {
    names.add(rootPackage.name);
  }

  const rushNames = readRushProjectNames(path.join(rootDir, 'rush.json'));
  if (rushNames) {
    for (const name of rushNames) {
      names.add(name);
    }
    return [...names];
  }

  const workspaceGlobs = getWorkspaceGlobs(rootDir, rootPackage);
  if (workspaceGlobs.length === 0) {
    return [...names];
  }

  const globs = globSync(workspaceGlobs, {
    cwd: rootDir,
    onlyDirectories: true,
    ignore: ['**/node_modules'],
    expandDirectories: false,
  });
  const discovered = new Set<string>();
  for (const relativeDir of globs.sort()) {
    const pkg = readJsonFile(path.join(rootDir, relativeDir, 'package.json'));
    if (pkg?.name && typeof pkg.name === 'string') {
      discovered.add(pkg.name);
    }
  }
  if (discovered.size === 0) {
    throw new Error(
      `The workspace configuration in ${rootDir} declares ` +
        `${JSON.stringify(workspaceGlobs)}, but no packages with a name ` +
        `field were found. Refusing to continue with an empty package list.`,
    );
  }
  for (const name of discovered) {
    names.add(name);
  }
  return [...names];
}

// Walk upwards to find the enclosing workspace root: a directory whose
// package.json declares workspaces, which contains a pnpm-workspace.yaml,
// lerna.json or rush.json. Also remember the nearest directory with a
// package.json so standalone packages (and their manifest-free
// subdirectories) still resolve to their own package instead of nothing.
function findEnclosing(dir: string): {
  workspaceRoot?: string;
  nearestPackageDir?: string;
} {
  let current = path.resolve(dir);
  let nearestPackageDir: string | undefined;
  for (;;) {
    if (
      nearestPackageDir === undefined &&
      existsSync(path.join(current, 'package.json'))
    ) {
      nearestPackageDir = current;
    }
    if (existsSync(path.join(current, 'rush.json'))) {
      return { workspaceRoot: current, nearestPackageDir };
    }
    if (existsSync(path.join(current, 'lerna.json'))) {
      return { workspaceRoot: current, nearestPackageDir };
    }
    const rootPackage = readJsonFile(path.join(current, 'package.json'));
    if (hasWorkspaces(rootPackage)) {
      return { workspaceRoot: current, nearestPackageDir };
    }
    if (existsSync(path.join(current, 'pnpm-workspace.yaml'))) {
      return { workspaceRoot: current, nearestPackageDir };
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return { nearestPackageDir };
    }
    current = parent;
  }
}

function hasWorkspaces(
  rootPackage: Record<string, unknown> | undefined,
): boolean {
  const raw = rootPackage?.workspaces;
  return (
    (Array.isArray(raw) && raw.length > 0) ||
    (!!raw &&
      typeof raw === 'object' &&
      Array.isArray((raw as Record<string, unknown>).packages) &&
      ((raw as Record<string, unknown>).packages as unknown[]).length > 0)
  );
}

function getWorkspaceGlobs(
  dir: string,
  rootPackage: Record<string, unknown> | undefined,
): string[] {
  // pnpm is authoritative at pnpm-workspace.yaml; a stale workspaces field
  // in package.json must not override it
  const pnpmWorkspace = readFileOrUndefined(
    path.join(dir, 'pnpm-workspace.yaml'),
  );
  if (pnpmWorkspace !== undefined) {
    return parsePnpmWorkspace(pnpmWorkspace);
  }
  const raw = rootPackage?.workspaces;
  if (Array.isArray(raw)) {
    return raw.filter((entry): entry is string => typeof entry === 'string');
  }
  if (raw && typeof raw === 'object' && Array.isArray((raw as any).packages)) {
    return (raw as any).packages.filter(
      (entry: unknown): entry is string => typeof entry === 'string',
    );
  }
  const lernaContent = readFileOrUndefined(path.join(dir, 'lerna.json'));
  if (lernaContent !== undefined) {
    const parsed = parseJsoncFile(lernaContent, path.join(dir, 'lerna.json'));
    const packages = (parsed as { packages?: unknown } | undefined)?.packages;
    if (packages === undefined) {
      return ['packages/*'];
    }
    if (!Array.isArray(packages)) {
      throw new Error('lerna.json "packages" is not an array');
    }
    return packages.filter(
      (entry): entry is string => typeof entry === 'string',
    );
  }
  return [];
}

// rush.json either lists project folder strings, or objects with a
// packageName and/or projectFolder property.
function readRushProjectNames(filePath: string): string[] | undefined {
  const content = readFileOrUndefined(filePath);
  if (content === undefined) {
    return undefined;
  }
  const parsed = parseJsoncFile(content, filePath);
  const projects = (parsed as { projects?: unknown } | undefined)?.projects;
  if (!Array.isArray(projects)) {
    throw new Error(`rush.json at ${filePath} does not have a projects array`);
  }
  const names = new Set<string>();
  for (const project of projects) {
    if (typeof project === 'string') {
      const pkg = readJsonFile(
        path.join(path.dirname(filePath), project, 'package.json'),
      );
      if (pkg?.name && typeof pkg.name === 'string') {
        names.add(pkg.name);
      }
      continue;
    }
    if (project && typeof project === 'object') {
      const packageName = (project as { packageName?: unknown }).packageName;
      const projectFolder = (project as { projectFolder?: unknown })
        .projectFolder;
      if (typeof packageName === 'string' && packageName) {
        names.add(packageName);
      } else if (typeof projectFolder === 'string') {
        const pkg = readJsonFile(
          path.join(path.dirname(filePath), projectFolder, 'package.json'),
        );
        if (pkg?.name && typeof pkg.name === 'string') {
          names.add(pkg.name);
        }
      }
    }
  }
  if (names.size === 0) {
    throw new Error(
      `rush.json at ${filePath} lists no projects with a package name; ` +
        'refusing to continue with an empty package list.',
    );
  }
  return [...names];
}

// Only a missing file is tolerated; existing but unreadable or malformed
// files are programming/environment errors and must not silently drop packages.
function readJsonFile(filePath: string): Record<string, unknown> | undefined {
  let content: string;
  try {
    content = readFileSync(filePath, 'utf8');
  } catch (error) {
    if (isNotFoundError(error)) {
      return undefined;
    }
    throw new Error(`Failed to read ${filePath}: ${messageOf(error)}`);
  }
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === 'object' ? parsed : undefined;
  } catch (error) {
    throw new Error(`Failed to parse ${filePath} as JSON: ${messageOf(error)}`);
  }
}

function readFileOrUndefined(filePath: string): string | undefined {
  try {
    return readFileSync(filePath, 'utf8');
  } catch (error) {
    if (isNotFoundError(error)) {
      return undefined;
    }
    throw new Error(`Failed to read ${filePath}: ${messageOf(error)}`);
  }
}

function parsePnpmWorkspace(yaml: string): string[] {
  let parsed: unknown;
  try {
    parsed = parseYaml(yaml);
  } catch (error) {
    throw new Error(`Failed to parse pnpm-workspace.yaml: ${messageOf(error)}`);
  }
  const packages = (parsed as { packages?: unknown } | null)?.packages;
  if (packages === undefined) {
    return [];
  }
  if (!Array.isArray(packages)) {
    throw new Error('pnpm-workspace.yaml "packages" is not an array');
  }
  return packages.filter((entry): entry is string => typeof entry === 'string');
}

function parseJsoncFile(
  content: string,
  filePath: string,
): Record<string, unknown> | undefined {
  const errors: ParseError[] = [];
  const parsed = parseJsonc(content, errors, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  if (errors.length > 0) {
    const first = errors[0];
    throw new Error(
      `Failed to parse ${filePath} as JSON with comments: ${
        first
          ? `error ${first.error} at offset ${first.offset}`
          : 'unknown error'
      }`,
    );
  }
  return parsed && typeof parsed === 'object' ? parsed : undefined;
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'ENOENT'
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
