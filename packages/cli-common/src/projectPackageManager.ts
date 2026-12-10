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
