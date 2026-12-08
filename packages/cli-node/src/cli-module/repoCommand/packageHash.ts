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

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { runOutput } from '@backstage/cli-common';
import type { Lockfile, PackageGraph } from '../../monorepo';
import type { SelectedPackage } from './types';

/** Bump when the way hashes are calculated changes */
const IMPLEMENTATION_VERSION = 'v3';

/** @internal */
export interface PackageHasherDeps {
  /** Lists the files of a directory that are tracked or not ignored */
  listFiles(dir: string): Promise<string[]>;
  readFile(file: string): Promise<Buffer>;
}

const defaultDeps: PackageHasherDeps = {
  async listFiles(dir) {
    const output = await runOutput(
      ['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      { cwd: dir },
    );
    return output.split('\0').filter(Boolean);
  },
  readFile: file => fs.readFile(file),
};

/**
 * Calculates hashes of packages that include the contents of their files, and
 * of their local dependencies, including uncommitted changes.
 *
 * Directory hashes are memoized, so a new hasher should be created for each
 * run in order to pick up changes made in between.
 *
 * @internal
 */
export function createPackageHasher(options: {
  graph: PackageGraph;
  lockfile: Lockfile;
  /** Files outside of the packages that affect all of them, for example the root package.json */
  sharedFiles?: string[];
  /** Directories whose files never count as package inputs, such as the success cache */
  excludeDirs?: string[];
  /** Identifies what is being run, which is part of every hash */
  target: {
    name: string;
    packageCommand: string[];
    scriptName: string;
  };
  deps?: PackageHasherDeps;
}) {
  const { graph, lockfile, target } = options;
  const deps = options.deps ?? defaultDeps;
  const sharedFiles = options.sharedFiles ?? [];
  const excludeDirs = options.excludeDirs ?? [];
  const dirHashes = new Map<string, Promise<string>>();

  // Workspace packages are not listed in Yarn Classic lockfiles, so fall
  // back to hashing the external dependency roots of the package instead
  // The child inherits the parent environment as well, so result-affecting
  // variables that are not part of the script assignments, such as NODE_ENV,
  // TZ and BACKSTAGE_OLD_TESTS, are part of the effective environment and
  // included in the hash
  const hashEnv = (item: SelectedPackage) => {
    const env: Record<string, string | undefined> = {
      ...process.env,
      FORCE_COLOR: 'true',
      ...item.scriptEnv,
    };
    // Yarn creates a fresh temporary bin directory for every invocation and
    // exports it, both directly and through PATH, which would otherwise
    // make every key differ between runs with identical inputs
    const transientBin = process.env.BERRY_BIN_FOLDER;
    delete env.BERRY_BIN_FOLDER;
    if (transientBin && env.PATH) {
      env.PATH = env.PATH.split(path.delimiter)
        .filter(entry => entry !== transientBin)
        .join(path.delimiter);
    }
    return JSON.stringify(
      Object.entries(env).sort(([a], [b]) => (a < b ? -1 : 1)),
    );
  };

  const dependencyTreeHash = (item: SelectedPackage): string => {
    try {
      return lockfile.getDependencyTreeHash(item.pkg.packageJson.name);
    } catch (error) {
      if (!(error as Error).message.includes('not found in lockfile')) {
        throw error;
      }
      // The local packages that the package depends on, including itself
      const localNames = new Set(
        graph.collectPackageNames([item.pkg.packageJson.name], dep =>
          dep.allLocalDependencies.keys(),
        ),
      );
      // The external dependencies of every one of them count, since a
      // change to what a local dependency resolves to affects this package too
      const roots = new Set<string>();
      for (const localName of localNames) {
        const packageJson =
          localName === item.pkg.packageJson.name
            ? item.pkg.packageJson
            : graph.get(localName)?.packageJson;
        const declared = {
          ...packageJson?.dependencies,
          ...packageJson?.devDependencies,
          ...packageJson?.peerDependencies,
          ...packageJson?.optionalDependencies,
        };
        for (const dep of Object.keys(declared)) {
          if (!localNames.has(dep)) {
            roots.add(dep);
          }
        }
      }
      return lockfile.getExternalDependencyTreeHash(Array.from(roots));
    }
  };

  const hashDir = (dir: string) => {
    let result = dirHashes.get(dir);
    if (!result) {
      result = (async () => {
        const files = (await deps.listFiles(dir))
          .filter(file => {
            const full = path.resolve(dir, file);
            return !excludeDirs.some(
              excluded =>
                full === excluded || full.startsWith(excluded + path.sep),
            );
          })
          .sort();
        const hash = crypto.createHash('sha1');
        for (const file of files) {
          let content: Buffer;
          try {
            content = await deps.readFile(path.resolve(dir, file));
          } catch (error) {
            // Tracked files that have been deleted still affect the result,
            // so they are hashed by name instead of by contents
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
              hash.update(`${file}\0deleted\0`);
              continue;
            }
            throw error;
          }
          hash.update(`${file}\0`);
          hash.update(content);
          hash.update('\0');
        }
        return hash.digest('hex');
      })();
      dirHashes.set(dir, result);
    }
    return result;
  };

  const hashSharedFiles = async () => {
    const hash = crypto.createHash('sha1');
    for (const file of sharedFiles) {
      try {
        hash.update(`${file}\0`);
        hash.update(await deps.readFile(file));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw error;
        }
      }
    }
    return hash.digest('hex');
  };
  let sharedHash: Promise<string> | undefined;

  return async (item: SelectedPackage, packageArgs: string[]) => {
    const name = item.pkg.packageJson.name;
    const hash = crypto.createHash('sha1');
    hash.update(
      [
        IMPLEMENTATION_VERSION,
        process.version,
        target.name,
        target.packageCommand.join(' '),
        target.scriptName,
        JSON.stringify([...item.scriptArgs, ...packageArgs]),
        hashEnv(item),
        await (sharedHash ??= hashSharedFiles()),
        dependencyTreeHash(item),
        await hashDir(item.pkg.dir),
      ].join('\0'),
    );

    // All local dependencies, not only the direct ones, since a change in
    // any of them can affect the result
    const dependencyNames = Array.from(
      graph.collectPackageNames([name], dep => dep.allLocalDependencies.keys()),
    )
      .filter(depName => depName !== name)
      .sort();
    for (const depName of dependencyNames) {
      const dep = graph.get(depName);
      if (dep) {
        hash.update(`\0${depName}:${await hashDir(dep.dir)}`);
      }
    }
    return hash.digest('hex');
  };
}
