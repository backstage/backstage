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

import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join as joinPath, relative, resolve as resolvePath } from 'node:path';
import fs from 'fs-extra';
import { Configuration, rspack } from '@rspack/core';
import { version as moduleVersion } from '../../../package.json';
import { BundlingPaths } from './paths';

const LOCKFILES = ['yarn.lock', 'pnpm-lock.yaml'];

// Serializes everything in the config, including the options of plugins.
// Functions, patterns and bigints are tagged with their type, since they would
// otherwise be dropped, or be the same as a string with the same text. Objects
// are numbered in the order they are visited, to tell which one is repeated.
function serializeConfig(config: Configuration): string {
  const seen = new Map<object, number>();
  return JSON.stringify(config, (_key, value: unknown) => {
    if (value instanceof RegExp) {
      return { RegExp: value.toString() };
    }
    if (typeof value === 'function') {
      return { Function: value.toString() };
    }
    if (typeof value === 'bigint') {
      return { BigInt: value.toString() };
    }
    if (typeof value !== 'object' || value === null) {
      return value;
    }
    const earlier = seen.get(value);
    if (earlier !== undefined) {
      return { Seen: earlier };
    }
    seen.set(value, seen.size);

    const name = value.constructor?.name;
    // Rspack tracks these values itself, and only rebuilds the modules that use
    // one that changed. The build info has a timestamp that always changes.
    if (name === 'DefinePlugin') {
      return name;
    }
    // Neither has properties of its own to spread
    if (value instanceof Map) {
      return { Map: [...value] };
    }
    if (value instanceof Set) {
      return { Set: [...value] };
    }
    if (Array.isArray(value) || !name || name === 'Object') {
      return value;
    }
    return { [name]: { ...value } };
  });
}

// Rspack assumes that files in node_modules only change along with the version
// of their package, but the entry points that the CLI generates there have no
// version of their own.
async function readInstalledEntryPoints(config: Configuration, from: string) {
  const { resolve } = createRequire(from);
  const contents: Record<string, string> = {};
  for (const entry of [config.entry].flat()) {
    if (typeof entry !== 'string') {
      continue;
    }
    let path: string;
    try {
      path = resolve(entry);
    } catch {
      continue; // Left for Rspack to report
    }
    if (/[\\/]node_modules[\\/]/.test(path)) {
      contents[entry] = await fs.readFile(path, 'utf8');
    }
  }
  return contents;
}

/**
 * Adds a persistent Rspack cache to the config of a production build.
 *
 * The only things that Rspack itself includes in the key of the cache are its
 * own version, `version` and the build dependencies. A changed option would
 * otherwise bring back modules that were built with the old one, see
 * https://github.com/web-infra-dev/rspack/issues/16559
 */
export async function withPersistentCache(
  config: Configuration,
  paths: BundlingPaths,
  cacheDir: string,
): Promise<Configuration> {
  const version = createHash('sha256')
    .update(moduleVersion)
    .update(serializeConfig(config))
    .update(
      JSON.stringify(
        await readInstalledEntryPoints(config, paths.targetPackageJson),
      ),
    )
    .digest('hex');

  // Tracked by content. The lockfile covers patched dependencies, which keep
  // their version, and package.json the browserslist config of the app.
  const buildDependencies = [
    paths.targetPackageJson,
    ...LOCKFILES.map(name => resolvePath(paths.root, name)),
  ].filter(path => fs.pathExistsSync(path));

  // Compilers that share a directory can corrupt it, so each bundle has its
  // own, see https://github.com/web-infra-dev/rspack/issues/17918
  const bundleName = relative(paths.root, paths.targetDist).replace(
    /[^\w.-]+/g,
    '-',
  );

  return {
    ...config,
    cache: {
      type: 'persistent',
      version,
      buildDependencies,
      storage: {
        type: 'filesystem',
        directory: joinPath(resolvePath(paths.root, cacheDir), bundleName),
      },
    },
    // The default as of Rspack 2.4, which warns if it's set. The older cache
    // never removes outdated minimizer results.
    ...(/^2\.[0-3]\./.test(rspack.rspackVersion) && {
      experiments: { ...config.experiments, newCache: true },
    }),
  };
}
