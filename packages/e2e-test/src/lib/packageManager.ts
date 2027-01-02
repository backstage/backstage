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

export type PackageManagerName = 'yarn' | 'pnpm';

/**
 * The commands that differ between the package managers, as argument lists.
 * Scripts run with `node --run`, which works the same way for both.
 */
export interface PackageManager {
  name: PackageManagerName;
  /** Arguments that select the package manager in the create-app CLI */
  createAppArgs(): string[];
  /** Installs the dependencies of the app */
  install(): string[];
}

const yarn: PackageManager = {
  name: 'yarn',
  createAppArgs: () => ['--package-manager', 'yarn'],
  install: () => ['yarn', 'install'],
};

const pnpm: PackageManager = {
  name: 'pnpm',
  createAppArgs: () => ['--package-manager', 'pnpm'],
  install: () => ['pnpm', 'install'],
};

export function getPackageManager(name: string): PackageManager {
  switch (name) {
    case 'yarn':
      return yarn;
    case 'pnpm':
      return pnpm;
    default:
      throw new Error(
        `Unsupported package manager '${name}', expected 'yarn' or 'pnpm'`,
      );
  }
}
