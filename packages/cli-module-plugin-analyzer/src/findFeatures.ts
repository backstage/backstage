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

import type { BackstagePackage } from '@backstage/cli-node';
import { targetPaths } from '@backstage/cli-common';
import { resolve } from 'node:path';
import { Project } from 'ts-morph';

export function findFeatures(packages: BackstagePackage[]) {
  const project = new Project({
    tsConfigFilePath: targetPaths.resolveInstallationRoot('tsconfig.json'),
    skipAddingFilesFromTsConfig: true,
  });
  const entries = packages.flatMap(({ dir, packageJson }) => {
    const { exports, name, main } = packageJson;
    const mounts =
      typeof exports === 'object' && exports !== null
        ? exports
        : { '.': exports ?? main ?? './src/index.ts' };
    return Object.entries(mounts).flatMap(([mount, source]) => {
      if (typeof source !== 'string') {
        throw new Error(
          `Expected a source path for export '${mount}' of ${name}`,
        );
      }
      if (!/\.[cm]?[jt]sx?$/.test(source)) {
        return [];
      }
      const path = resolve(dir, source);
      const file = project.addSourceFileAtPath(path);
      return [
        {
          packageName: name,
          name: mount === '.' ? name : name + mount.slice(1),
          path,
          file,
        },
      ];
    });
  });
  // Load every candidate before asking for types so all queries use one program.
  return entries.flatMap(({ packageName, name, path, file }) => {
    const symbol = file.getDefaultExportSymbol();
    const feature = symbol?.getTypeAtLocation(file);
    if (feature?.isAny() || feature?.isUnknown()) {
      throw new Error(`Cannot determine the default export type of ${name}`);
    }
    const type = feature?.getProperty('$$type');
    const kind = type?.getTypeAtLocation(file).getLiteralValue();
    return kind === '@backstage/FrontendPlugin' ||
      kind === '@backstage/FrontendModule' ||
      kind === '@backstage/FrontendFeatureLoader'
      ? [{ packageName, name, path }]
      : [];
  });
}
