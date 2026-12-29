/*
 * Copyright 2024 The Backstage Authors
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
import { BackstagePackageJson, PackageGraph } from '@backstage/cli-node';
import chalk from 'chalk';
import { resolve as resolvePath, join as joinPath } from 'node:path';
import { cli } from 'cleye';
import { readJson, writeJson } from 'fs-extra';
import { minimatch } from 'minimatch';
import { runInstall } from '../../lib/utils';
import { getCatalogName, isBumpedRange } from '../../lib/catalogs';
import replace from 'replace-in-file';
import { detectPackageManager } from '@backstage/cli-node/alpha';
import type { CliCommandContext } from '@backstage/cli-node';

declare module 'replace-in-file' {
  export default function (config: {
    files: string | string[];
    processor: (content: string, file: string) => string;
    ignore?: string | string[];
    allowEmptyPaths?: boolean;
  }): Promise<
    {
      file: string;
      hasChanged: boolean;
      numMatches?: number;
      numReplacements?: number;
    }[]
  >;
}

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: { pattern, skipCodeChanges },
  } = cli(
    {
      name: info.usage,
      booleanFlagNegation: true,
      flags: {
        pattern: {
          type: String,
          description: 'Override glob for matching packages to upgrade',
        },
        skipCodeChanges: {
          type: Boolean,
          description: 'Skip code changes and only update package.json files',
        },
      },
    },
    undefined,
    args,
  );

  const changed = await migrateMovedPackages({
    pattern,
    skipCodeChanges,
  });

  if (changed) {
    await runInstall(await detectPackageManager());
  }
};

export async function migrateMovedPackages(options?: {
  pattern?: string;
  skipCodeChanges?: boolean;
  /**
   * Only migrates the dependencies that `versions:bump` updates, with or
   * without `--catalog <catalog>`. Without this option all dependencies are
   * migrated.
   */
  onlyBumped?: { names: ReadonlySet<string>; catalog?: string };
}) {
  console.log(
    'Checking for moved packages to the @backstage-community namespace...',
  );
  const packages = await PackageGraph.listTargetPackages();
  const packageManager = await detectPackageManager();
  const catalogs = await packageManager.readCatalogs?.();
  // A moved package that refers to a catalog gets an entry in that catalog
  const catalogUpdates = new Map<string, Map<string, string>>();
  const changedPackages = new Array<{
    pkg: (typeof packages)[number];
    movedPackages: Map<string, string>;
  }>();

  for (const pkg of packages) {
    const pkgName = pkg.packageJson.name;
    // The source code of a package is migrated as a whole, so a moved package
    // is only migrated when each of its declarations in the package is.
    // Otherwise the code could import the new name while only a development
    // dependency declares it.
    const leftAlone = new Set<string>();
    const moves = new Array<{
      depsObj: Record<string, string>;
      depType: string;
      depName: string;
      depVersion: string;
      movedPackageName: string;
      catalogEntry?: { catalogName: string; version: string };
    }>();

    for (const depType of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ] as const) {
      const depsObj = pkg.packageJson[depType];
      if (!depsObj) {
        continue;
      }
      for (const [depName, depVersion] of Object.entries(depsObj)) {
        if (options?.pattern && !minimatch(depName, options.pattern)) {
          continue;
        }
        if (
          options?.onlyBumped &&
          (!options.onlyBumped.names.has(depName) ||
            !isBumpedRange(
              depVersion,
              options.onlyBumped.catalog,
              Boolean(catalogs),
            ))
        ) {
          leftAlone.add(depName);
          continue;
        }
        let packageInfo: BackstagePackageJson;
        try {
          packageInfo = await readJson(
            require.resolve(`${depName}/package.json`, {
              paths: [pkg.dir],
            }),
          );
        } catch (ex) {
          // An optional dependency is often not installed, for example one
          // for another platform
          if (depType !== 'optionalDependencies') {
            console.warn(
              chalk.yellow(
                `Could not find package.json for ${depName}@${depVersion} in ${pkgName} (${depType})`,
              ),
            );
          }
          continue;
        }

        const movedPackageName = packageInfo.backstage?.moved;
        if (!movedPackageName) {
          continue;
        }

        if (
          Object.hasOwn(depsObj, movedPackageName) &&
          depsObj[movedPackageName] !== depVersion
        ) {
          console.warn(
            chalk.yellow(
              `Skipping the moved package ${depName} in ${pkgName} (${depType}), since ${movedPackageName} is already declared with a different range`,
            ),
          );
          leftAlone.add(depName);
          continue;
        }

        const catalogName = getCatalogName(depVersion);
        // The new name can't get an entry in a catalog that can't be read
        if (catalogName && !catalogs) {
          console.warn(
            chalk.yellow(
              `Skipping the moved package ${depName} in ${pkgName} (${depType}), since versions:migrate does not support catalogs with ${packageManager.name()}`,
            ),
          );
          leftAlone.add(depName);
          continue;
        }
        const catalog = catalogName ? catalogs?.[catalogName] : undefined;
        let catalogEntry: { catalogName: string; version: string } | undefined;
        if (catalogName && catalog?.[movedPackageName] === undefined) {
          // Without a version to copy, the new name would refer to nothing
          if (catalog?.[depName] === undefined) {
            console.warn(
              chalk.yellow(
                `Skipping the moved package ${depName} in ${pkgName} (${depType}), since the ${catalogName} catalog has no entry for it`,
              ),
            );
            leftAlone.add(depName);
            continue;
          }
          catalogEntry = { catalogName, version: catalog[depName] };
        }
        moves.push({
          depsObj,
          depType,
          depName,
          depVersion,
          movedPackageName,
          catalogEntry,
        });
      }
    }

    const movedPackages = new Map<string, string>();
    for (const move of moves) {
      const { depsObj, depType, depName, depVersion, movedPackageName } = move;
      if (leftAlone.has(depName)) {
        console.warn(
          chalk.yellow(
            `Skipping the moved package ${depName} in ${pkgName} (${depType}), since another declaration of it in ${pkgName} is left as it is`,
          ),
        );
        continue;
      }
      if (move.catalogEntry) {
        const { catalogName, version } = move.catalogEntry;
        const entries = catalogUpdates.get(catalogName) ?? new Map();
        entries.set(movedPackageName, version);
        catalogUpdates.set(catalogName, entries);
      }

      movedPackages.set(depName, movedPackageName);
      console.log(
        chalk.yellow(
          `Found a moved package ${depName}@${depVersion} -> ${movedPackageName} in ${pkgName} (${depType})`,
        ),
      );

      depsObj[movedPackageName] = depsObj[depName];
      delete depsObj[depName];
    }

    if (movedPackages.size > 0) {
      changedPackages.push({ pkg, movedPackages });
    }
  }

  // The catalogs are written first, so that a failure there leaves the
  // package.json files as they were
  if (catalogUpdates.size > 0) {
    await packageManager.updateCatalogs!(
      Object.fromEntries(
        Array.from(catalogUpdates, ([catalogName, entries]) => [
          catalogName,
          Object.fromEntries(entries),
        ]),
      ),
    );
  }

  for (const { pkg, movedPackages } of changedPackages) {
    await writeJson(resolvePath(pkg.dir, 'package.json'), pkg.packageJson, {
      spaces: 2,
    });

    if (!options?.skipCodeChanges) {
      // Replace all occurrences of the old package names in the code.
      const files = await replace({
        files: joinPath(pkg.dir, 'src', '**'),
        allowEmptyPaths: true,
        processor: content => {
          return Array.from(movedPackages.entries()).reduce(
            (newContent, [oldName, newName]) => {
              return newContent
                .replace(new RegExp(`"${oldName}"`, 'g'), `"${newName}"`)
                .replace(new RegExp(`'${oldName}'`, 'g'), `'${newName}'`)
                .replace(new RegExp(`${oldName}/`, 'g'), `${newName}/`);
            },
            content,
          );
        },
      });

      if (files.length > 0) {
        console.log(
          chalk.green(
            `Updated ${files.length} files in ${pkg.packageJson.name} to use the new package names`,
          ),
        );
      }
    }
  }

  return changedPackages.length > 0;
}
