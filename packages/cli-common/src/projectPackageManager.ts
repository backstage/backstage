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

import fs from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import yaml from 'yaml';

const SUPPORTED_PACKAGE_MANAGERS = ['yarn', 'pnpm'];

/**
 * What the files in a project directory say about its package manager.
 *
 * @alpha
 */
export type ProjectPackageManager = {
  /**
   * The package manager that the files decide, or undefined when they don't
   * decide it.
   */
  name?: 'yarn' | 'pnpm';

  /**
   * The package manager that the `package.json` file declares, also when it
   * isn't supported, and the field that declares it.
   */
  declared?: {
    name: string;
    field: 'packageManager' | 'devEngines.packageManager';
  };

  /**
   * A supported package manager that `devEngines.packageManager` names, when
   * the `packageManager` field names a different supported one and wins.
   */
  overriddenDevEngine?: string;

  /** Whether the directory has a `pnpm-lock.yaml` file. */
  hasPnpmLockfile: boolean;

  /** Whether the directory has a `yarn.lock` file. */
  hasYarnLockfile: boolean;
};

/**
 * Decides the package manager of the project in a directory from its files.
 * The lookup of the workspace root uses this rule, so tools that detect the
 * package manager of a project can use it to agree with that lookup.
 *
 * The `packageManager` field of the `package.json` file decides when it names
 * Yarn or pnpm. Without that field, `devEngines.packageManager` decides, where
 * the first supported entry counts. That way a lockfile left behind after a
 * migration doesn't count. Otherwise a `pnpm-lock.yaml` file means pnpm, and
 * a `yarn.lock` file means Yarn.
 *
 * @param dir - The project directory.
 * @param packageJson - The contents of the `package.json` file in the
 * directory, or undefined when there is none.
 * @alpha
 */
export function detectProjectPackageManager(
  dir: string,
  packageJson: Record<string, unknown> | undefined,
): ProjectPackageManager {
  const hasPnpmLockfile = fs.existsSync(resolvePath(dir, 'pnpm-lock.yaml'));
  const hasYarnLockfile = fs.existsSync(resolvePath(dir, 'yarn.lock'));

  const packageManager = packageJson?.packageManager;
  const fromPackageManager =
    typeof packageManager === 'string'
      ? packageManager.split('@')[0]
      : undefined;

  const devEngines = packageJson?.devEngines as
    | { packageManager?: unknown }
    | undefined;
  const devEngineNames = [devEngines?.packageManager].flat().flatMap(entry => {
    const name = (entry as { name?: unknown } | undefined)?.name;
    return typeof name === 'string' ? [name] : [];
  });
  const supportedDevEngine = devEngineNames.find(name =>
    SUPPORTED_PACKAGE_MANAGERS.includes(name),
  );

  let declared: ProjectPackageManager['declared'];
  let overriddenDevEngine: string | undefined;
  if (fromPackageManager !== undefined) {
    declared = { name: fromPackageManager, field: 'packageManager' };
    if (
      SUPPORTED_PACKAGE_MANAGERS.includes(fromPackageManager) &&
      supportedDevEngine !== undefined &&
      supportedDevEngine !== fromPackageManager
    ) {
      overriddenDevEngine = supportedDevEngine;
    }
  } else {
    const fromDevEngines = supportedDevEngine ?? devEngineNames[0];
    if (fromDevEngines !== undefined) {
      declared = { name: fromDevEngines, field: 'devEngines.packageManager' };
    }
  }

  let name: ProjectPackageManager['name'];
  if (declared?.name === 'yarn' || declared?.name === 'pnpm') {
    name = declared.name;
  } else if (hasPnpmLockfile) {
    name = 'pnpm';
  } else if (hasYarnLockfile) {
    name = 'yarn';
  }

  return {
    name,
    declared,
    overriddenDevEngine,
    hasPnpmLockfile,
    hasYarnLockfile,
  };
}

/**
 * The workspace that a project directory is the root of. The `type` says
 * where the workspace declares its packages: `pnpm` for the `packages` field
 * of a `pnpm-workspace.yaml` file, and `workspaces` for the `workspaces` field
 * of the `package.json` file. A `pnpm-workspace.yaml` file that can't be parsed
 * has a `parseError` instead of `patterns`.
 *
 * @alpha
 */
export type ProjectWorkspace =
  | {
      type: 'pnpm';
      /** The patterns that select the packages of the workspace. */
      patterns: string[];
    }
  | {
      type: 'pnpm';
      /** The error from parsing the `pnpm-workspace.yaml` file. */
      parseError: unknown;
    }
  | {
      type: 'workspaces';
      /**
       * The patterns that select the packages of the workspace, or undefined
       * when the field holds no list of patterns.
       */
      patterns?: string[];
    };

/**
 * Decides which kind of workspace a project directory is the root of, if any,
 * from its files. The lookup of the workspace root uses this rule, so tools
 * that read the packages of a workspace can use it to agree with that lookup.
 *
 * In a Yarn project, only the `workspaces` field of the `package.json` file
 * counts, and a `pnpm-workspace.yaml` file isn't read. A Yarn project is a
 * directory with a `package.json` file for which
 * {@link detectProjectPackageManager} decides on Yarn. Anywhere else, a
 * `pnpm-workspace.yaml` file with a `packages` field makes the directory the
 * root of a pnpm workspace, also when the `package.json` file has a
 * `workspaces` field, which pnpm doesn't read. A file that can't be parsed
 * counts as one with a `packages` field, and a file with only settings
 * belongs to a single package. Without such a file, the `workspaces` field
 * counts.
 *
 * @param dir - The project directory.
 * @param packageJson - The contents of the `package.json` file in the
 * directory, or undefined when there is none.
 * @alpha
 */
export function detectProjectWorkspace(
  dir: string,
  packageJson: Record<string, unknown> | undefined,
): ProjectWorkspace | undefined {
  const fromWorkspacesField = (): ProjectWorkspace | undefined => {
    const workspaces = packageJson?.workspaces;
    if (!workspaces) {
      return undefined;
    }
    const patterns = Array.isArray(workspaces)
      ? workspaces
      : (workspaces as { packages?: unknown }).packages;
    return {
      type: 'workspaces',
      patterns: Array.isArray(patterns) ? patterns : undefined,
    };
  };

  // A lockfile alone makes no Yarn project, so that a stray yarn.lock in a
  // directory without a package.json file doesn't hide a pnpm workspace
  if (
    packageJson !== undefined &&
    detectProjectPackageManager(dir, packageJson).name === 'yarn'
  ) {
    return fromWorkspacesField();
  }

  const pnpmWorkspacePath = resolvePath(dir, 'pnpm-workspace.yaml');
  if (fs.existsSync(pnpmWorkspacePath)) {
    try {
      const data = yaml.parse(fs.readFileSync(pnpmWorkspacePath, 'utf8'));
      if (Array.isArray(data?.packages)) {
        return { type: 'pnpm', patterns: data.packages };
      }
    } catch (error) {
      return { type: 'pnpm', parseError: error };
    }
  }

  return fromWorkspacesField();
}
