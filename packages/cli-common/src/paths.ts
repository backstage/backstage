/*
 * Copyright 2020 The Backstage Authors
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

import fs from 'node:fs';
import {
  dirname,
  posix,
  relative,
  resolve as resolvePath,
  sep,
} from 'node:path';
import {
  detectProjectPackageManager,
  detectProjectWorkspace,
} from './projectPackageManager';

/**
 * The name of the backstage's config file
 *
 * @public
 */
export const BACKSTAGE_JSON = 'backstage.json';

/**
 * A function that takes a set of path fragments and resolves them into a
 * single complete path, relative to some root.
 *
 * @public
 */
export type ResolveFunc = (...paths: string[]) => string;

/**
 * Resolved paths relative to the target project, based on `process.cwd()`.
 * Lazily initialized on first property access. Re-resolves automatically
 * when `process.cwd()` changes.
 *
 * @public
 */
export type TargetPaths = {
  /** The target package directory. */
  dir: string;

  /**
   * The target monorepo root directory. This is the same directory as
   * {@link TargetPaths.workspaceRootDir}.
   *
   * @deprecated Use {@link TargetPaths.workspaceRootDir} or
   * {@link TargetPaths.installationRootDir}, depending on which root is needed.
   */
  rootDir: string;

  /**
   * The root directory of the package manager workspace that contains the
   * target directory. This is the nearest directory with a
   * `pnpm-workspace.yaml` file that has a `packages` field, or with a
   * `package.json` that has a `workspaces` field. A `pnpm-workspace.yaml`
   * file with only settings belongs to a single package. pnpm reads its
   * workspace packages from `pnpm-workspace.yaml`, so a `workspaces` field
   * below a `pnpm-workspace.yaml` file with a `packages` field doesn't start
   * a workspace of its own.
   *
   * A Yarn project is never part of a pnpm workspace. One with a `workspaces`
   * field is always a workspace of its own, and in and above one without that
   * field only the `workspaces` field counts. A Yarn project is a directory
   * whose `packageManager` field names Yarn, or that has no `packageManager`
   * field and a `devEngines.packageManager` that names Yarn, or where neither
   * names Yarn or pnpm and there is a `yarn.lock` file but no
   * `pnpm-lock.yaml`.
   *
   * The lockfile and the package manager configuration live in the workspace
   * root, and installs act on everything inside it.
   *
   * Falls back to the target directory when it is not inside a workspace.
   */
  workspaceRootDir: string;

  /**
   * The root directory of the Backstage installation that contains the target
   * directory. In a pnpm workspace, this is the nearest directory with a
   * `backstage.json` file, up to and including the workspace root, so a
   * Backstage installation can live in a subdirectory of a larger workspace.
   * In a Yarn workspace, it is the workspace root.
   *
   * Falls back to the workspace root when there is no such file.
   */
  installationRootDir: string;

  /**
   * The `backstage.json` file in the root of the Backstage installation,
   * which may not exist.
   */
  backstageJsonPath: string;

  /** Resolve a path relative to the target package directory. */
  resolve: ResolveFunc;

  /**
   * Resolve a path relative to the target repo root.
   *
   * @deprecated Use {@link TargetPaths.resolveWorkspaceRoot} or
   * {@link TargetPaths.resolveInstallationRoot}, depending on which root is
   * needed.
   */
  resolveRoot: ResolveFunc;

  /** Resolve a path relative to the workspace root. */
  resolveWorkspaceRoot: ResolveFunc;

  /** Resolve a path relative to the Backstage installation root. */
  resolveInstallationRoot: ResolveFunc;

  /**
   * Convert an absolute directory path to the form that CLIs use for
   * repository-relative arguments: relative to the target repo root, with
   * forward slashes on every platform.
   */
  relativeRoot: (dir: string) => string;
};

/**
 * Resolved paths relative to a specific package in the repository.
 *
 * @public
 */
export type OwnPaths = {
  /** The package root directory. */
  dir: string;

  /** The monorepo root directory containing the package. */
  rootDir: string;

  /** Resolve a path relative to the package root. */
  resolve: ResolveFunc;

  /** Resolve a path relative to the monorepo root containing the package. */
  resolveRoot: ResolveFunc;
};

/**
 * Common paths and resolve functions used by the cli.
 * Currently assumes it is being executed within a monorepo.
 *
 * @public
 * @deprecated Use {@link targetPaths} and {@link findOwnPaths} instead.
 */
export type Paths = {
  ownDir: string;
  ownRoot: string;
  targetDir: string;
  targetRoot: string;
  resolveOwn: ResolveFunc;
  resolveOwnRoot: ResolveFunc;
  resolveTarget: ResolveFunc;
  resolveTargetRoot: ResolveFunc;
};

// Looks for a package.json with a workspace config to identify the root of the monorepo
export function findRootPath(
  searchDir: string,
  filterFunc: (pkgJsonPath: string) => boolean,
): string | undefined {
  let path = searchDir;

  // Some confidence check to avoid infinite loop
  for (let i = 0; i < 1000; i++) {
    const packagePath = resolvePath(path, 'package.json');
    const exists = fs.existsSync(packagePath);
    if (exists && filterFunc(packagePath)) {
      return path;
    }

    const newPath = dirname(path);
    if (newPath === path) {
      return undefined;
    }
    path = newPath;
  }

  throw new Error(
    `Iteration limit reached when searching for root package.json at ${searchDir}`,
  );
}

// Finds the root of the monorepo that the package exists in.
export function findOwnRootDir(ownDir: string) {
  const isLocal = fs.existsSync(resolvePath(ownDir, 'src'));
  if (!isLocal) {
    throw new Error(
      'Tried to access monorepo package root dir outside of Backstage repository',
    );
  }

  const rootDir = findRootPath(ownDir, pkgJsonPath => {
    try {
      const content = fs.readFileSync(pkgJsonPath, 'utf8');
      const data = JSON.parse(content);
      return Boolean(data.workspaces);
    } catch (error) {
      throw new Error(
        `Failed to read package.json at '${pkgJsonPath}', ${error}`,
      );
    }
  });

  if (!rootDir) {
    throw new Error(`No monorepo root found when searching from '${ownDir}'`);
  }

  return rootDir;
}

// Hierarchical directory cache shared across all OwnPathsImpl instances.
// When we resolve a searchDir to its package root, we also cache every
// intermediate directory, so sibling directories share work.
const dirCache = new Map<string, string>();

class OwnPathsImpl implements OwnPaths {
  static #instanceCache = new Map<string, OwnPathsImpl>();

  static find(searchDir: string): OwnPathsImpl {
    const dir = OwnPathsImpl.findDir(searchDir);
    let instance = OwnPathsImpl.#instanceCache.get(dir);
    if (!instance) {
      instance = new OwnPathsImpl(dir);
      OwnPathsImpl.#instanceCache.set(dir, instance);
    }
    return instance;
  }

  static findDir(searchDir: string): string {
    const visited: string[] = [];
    let dir = searchDir;

    for (let i = 0; i < 1000; i++) {
      const cached = dirCache.get(dir);
      if (cached !== undefined) {
        for (const d of visited) {
          dirCache.set(d, cached);
        }
        return cached;
      }

      visited.push(dir);

      if (fs.existsSync(resolvePath(dir, 'package.json'))) {
        for (const d of visited) {
          dirCache.set(d, dir);
        }
        return dir;
      }

      const newDir = dirname(dir);
      if (newDir === dir) {
        break;
      }
      dir = newDir;
    }

    throw new Error(
      `No package.json found while searching for package root of ${searchDir}`,
    );
  }

  #dir: string;
  #rootDir: string | undefined;

  private constructor(dir: string) {
    this.#dir = dir;
  }

  get dir(): string {
    return this.#dir;
  }

  get rootDir(): string {
    this.#rootDir ??= findOwnRootDir(this.#dir);
    return this.#rootDir;
  }

  resolve = (...paths: string[]): string => {
    return resolvePath(this.#dir, ...paths);
  };

  resolveRoot = (...paths: string[]): string => {
    return resolvePath(this.rootDir, ...paths);
  };
}

/**
 * Converts a directory to a root-relative posix path: relative to the
 * repository root, with forward slashes on every platform.
 *
 * @public
 */
export function relativeRootPath(rootDir: string, dir: string): string {
  return relative(rootDir, dir).split(sep).join(posix.sep);
}

// Used by the test utility in testUtils.ts to override targetPaths
export let targetPathsOverride: TargetPaths | undefined;

/** @internal */
export function setTargetPathsOverride(override: TargetPaths | undefined) {
  targetPathsOverride = override;
}

/**
 * Reads the `package.json` file in `dir`, or returns undefined when there is
 * none. A file that can't be read or parsed is an error, unless `lenient` is
 * set, where it counts as a file that declares nothing.
 */
function readPackageJson(
  dir: string,
  options?: { lenient?: boolean },
): Record<string, unknown> | undefined {
  const pkgJsonPath = resolvePath(dir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) {
    return undefined;
  }
  try {
    const content = fs.readFileSync(pkgJsonPath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    if (options?.lenient) {
      return {};
    }
    throw new Error(
      `Failed to parse '${pkgJsonPath}' while searching for root, ${error}`,
    );
  }
}

/**
 * Returns true if `dir` is the root of a Yarn project, which needs a
 * `package.json` file. The alpha entry point exports the rule, so that other
 * tools can agree with this lookup.
 */
function isYarnProject(
  dir: string,
  packageJson: Record<string, unknown> | undefined,
): boolean {
  return (
    packageJson !== undefined &&
    detectProjectPackageManager(dir, packageJson).name === 'yarn'
  );
}

/**
 * Returns true if `dir` is below the root of a pnpm workspace, which is a
 * directory with a `pnpm-workspace.yaml` file that has a `packages` field.
 * pnpm reads its workspace packages from that file and treats the directories
 * below it as part of the workspace. A file with only settings belongs to a
 * single package and is passed by, as in the lookup of the root itself. The
 * search stops at a Yarn project, whose `pnpm-workspace.yaml` file is not
 * read.
 *
 * Before pnpm was supported, nothing above a directory with a `workspaces`
 * field was read. A file up there that can't be read or parsed therefore
 * never fails the lookup and never moves the root: such a `package.json`
 * file declares nothing, and such a `pnpm-workspace.yaml` file starts no
 * workspace for the directories below it.
 */
function isInPnpmWorkspace(dir: string): boolean {
  const parentDir = dirname(dir);
  if (parentDir === dir) {
    return false;
  }
  let inPnpmWorkspace = false;
  findAncestorDir(parentDir, path => {
    const packageJson = readPackageJson(path, { lenient: true });
    if (isYarnProject(path, packageJson)) {
      return true;
    }
    const workspace = detectProjectWorkspace(path, packageJson);
    if (workspace?.type !== 'pnpm') {
      return false;
    }
    inPnpmWorkspace = workspace.parseError === undefined;
    return true;
  });
  return inPnpmWorkspace;
}

/**
 * Returns the nearest directory from `dir` up to and including `stopDir`, or
 * up to the file system root, that matches the predicate.
 */
function findAncestorDir(
  dir: string,
  predicate: (path: string) => boolean,
  stopDir?: string,
): string | undefined {
  let path = dir;
  for (let i = 0; i < 1000; i++) {
    if (predicate(path)) {
      return path;
    }
    const newPath = dirname(path);
    if (path === stopDir || newPath === path) {
      return undefined;
    }
    path = newPath;
  }
  throw new Error(`Iteration limit reached when searching from ${dir}`);
}

/**
 * Finds the root of the Yarn, npm, or pnpm workspace that contains `dir`, and
 * whether it is a pnpm workspace. Each directory is judged by the rule that
 * the alpha entry point exports as `detectProjectWorkspace`. pnpm reads its
 * workspace packages from the `packages` field of `pnpm-workspace.yaml`, so
 * below such a file the `workspaces` field doesn't start a workspace. A
 * `pnpm-workspace.yaml` file with only settings belongs to a single package
 * and starts no workspace.
 *
 * A Yarn project is never part of a pnpm workspace, and a
 * `pnpm-workspace.yaml` file in a Yarn project is not read. One with a
 * `workspaces` field is always a workspace of its own. In and above one
 * without that field, only the `workspaces` field counts, as it did before
 * pnpm was supported.
 */
function findWorkspaceRoot(
  dir: string,
): { dir: string; isPnpm: boolean } | undefined {
  let inYarnProject = false;
  // The kind of workspace that the root is, by the shared rule, also when a
  // Yarn project below it made its workspaces field count
  let isPnpm = false;
  // Set once the search has passed a directory with a workspaces field, where
  // it ended before pnpm was supported. See isInPnpmWorkspace.
  let lenient = false;
  const rootDir = findAncestorDir(dir, path => {
    const packageJson = readPackageJson(path, { lenient });
    const workspace = detectProjectWorkspace(path, packageJson);
    isPnpm = workspace?.type === 'pnpm';
    if (!inYarnProject && isYarnProject(path, packageJson)) {
      inYarnProject = true;
    }
    if (inYarnProject) {
      return Boolean(packageJson?.workspaces);
    }
    if (isPnpm) {
      return true;
    }
    if (workspace === undefined) {
      return false;
    }
    if (!isInPnpmWorkspace(path)) {
      return true;
    }
    lenient = true;
    return false;
  });
  return rootDir === undefined ? undefined : { dir: rootDir, isPnpm };
}

class TargetPathsImpl implements TargetPaths {
  #cwd: string | undefined;
  #dir: string | undefined;
  #workspaceRootDir: string | undefined;
  #isPnpmWorkspace = false;
  #installationRootDir: string | undefined;

  get dir(): string {
    if (targetPathsOverride) {
      return targetPathsOverride.dir;
    }
    const cwd = process.cwd();
    if (this.#dir !== undefined && this.#cwd === cwd) {
      return this.#dir;
    }
    this.#cwd = cwd;
    this.#workspaceRootDir = undefined;
    this.#isPnpmWorkspace = false;
    this.#installationRootDir = undefined;
    // Drive letter can end up being lowercased here on Windows, bring back to uppercase for consistency
    this.#dir = fs
      .realpathSync(cwd)
      .replace(/^[a-z]:/, str => str.toUpperCase());
    return this.#dir;
  }

  get rootDir(): string {
    return this.workspaceRootDir;
  }

  get workspaceRootDir(): string {
    if (targetPathsOverride) {
      return targetPathsOverride.workspaceRootDir;
    }
    // Access dir first to ensure cwd is fresh, which also invalidates the roots on cwd change
    const dir = this.dir;
    if (this.#workspaceRootDir !== undefined) {
      return this.#workspaceRootDir;
    }
    // Lazy init to only crash commands that require a monorepo when we're not in one
    const workspaceRoot = findWorkspaceRoot(dir);
    this.#workspaceRootDir = workspaceRoot?.dir ?? dir;
    this.#isPnpmWorkspace = workspaceRoot?.isPnpm ?? false;
    return this.#workspaceRootDir;
  }

  get installationRootDir(): string {
    if (targetPathsOverride) {
      return targetPathsOverride.installationRootDir;
    }
    const dir = this.dir;
    if (this.#installationRootDir !== undefined) {
      return this.#installationRootDir;
    }
    const workspaceRootDir = this.workspaceRootDir;
    // A Yarn workspace is a single Backstage installation. In a pnpm
    // workspace, the backstage.json file marks an installation in a
    // subdirectory, since pnpm reads no package list from its package.json.
    this.#installationRootDir = this.#isPnpmWorkspace
      ? findAncestorDir(
          dir,
          path => fs.existsSync(resolvePath(path, BACKSTAGE_JSON)),
          workspaceRootDir,
        ) ?? workspaceRootDir
      : workspaceRootDir;
    return this.#installationRootDir;
  }

  get backstageJsonPath(): string {
    if (targetPathsOverride) {
      return targetPathsOverride.backstageJsonPath;
    }
    return resolvePath(this.installationRootDir, BACKSTAGE_JSON);
  }

  resolve = (...paths: string[]): string => {
    if (targetPathsOverride) {
      return targetPathsOverride.resolve(...paths);
    }
    return resolvePath(this.dir, ...paths);
  };

  resolveRoot = (...paths: string[]): string => {
    return this.resolveWorkspaceRoot(...paths);
  };

  resolveWorkspaceRoot = (...paths: string[]): string => {
    if (targetPathsOverride) {
      return targetPathsOverride.resolveWorkspaceRoot(...paths);
    }
    return resolvePath(this.workspaceRootDir, ...paths);
  };

  resolveInstallationRoot = (...paths: string[]): string => {
    if (targetPathsOverride) {
      return targetPathsOverride.resolveInstallationRoot(...paths);
    }
    return resolvePath(this.installationRootDir, ...paths);
  };

  relativeRoot = (dir: string): string => {
    if (targetPathsOverride) {
      return targetPathsOverride.relativeRoot(dir);
    }
    return relativeRootPath(this.rootDir, dir);
  };
}

/**
 * Lazily resolved paths relative to the target project. Import this directly
 * for cwd-based path resolution without needing `__dirname`.
 *
 * @public
 */
export const targetPaths: TargetPaths = new TargetPathsImpl();

/**
 * Find paths relative to the package that the calling code lives in.
 *
 * Results are cached per package root, and the package root lookup uses a
 * hierarchical directory cache so that multiple calls from different
 * subdirectories within the same package share work.
 *
 * @public
 */
export function findOwnPaths(searchDir: string): OwnPaths {
  return OwnPathsImpl.find(searchDir);
}

/**
 * Find paths related to a package and its execution context.
 *
 * @public
 * @deprecated Use {@link targetPaths} for cwd-based paths and
 * {@link findOwnPaths} for package-relative paths instead.
 *
 * @example
 *
 * const paths = findPaths(__dirname)
 */
export function findPaths(searchDir: string): Paths {
  const own = findOwnPaths(searchDir);
  return {
    get ownDir() {
      return own.dir;
    },
    get ownRoot() {
      return own.rootDir;
    },
    get targetDir() {
      return targetPaths.dir;
    },
    get targetRoot() {
      return targetPaths.workspaceRootDir;
    },
    resolveOwn: own.resolve,
    resolveOwnRoot: own.resolveRoot,
    resolveTarget: targetPaths.resolve,
    resolveTargetRoot: targetPaths.resolveWorkspaceRoot,
  };
}
