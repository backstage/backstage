/*
 * Copyright 2023 The Backstage Authors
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

import { extname } from 'node:path';
import { BackstagePackageJson } from '@backstage/cli-node';
import { parseBuildScript } from './role';

export interface EntryPoint {
  mount: string;
  path: string;
  name: string;
  ext: string;
}

// Fall back to the conventional source entry point for backwards compatibility.
const defaultIndex = {
  mount: '.',
  path: 'src/index.ts',
  name: 'index',
  ext: '.ts',
};

export const SCRIPT_LOADERS = {
  '.js': 'js',
  '.jsx': 'jsx',
  '.ts': 'ts',
  '.tsx': 'tsx',
  '.mjs': 'js',
  '.mts': 'ts',
  '.cjs': 'js',
  '.cts': 'ts',
} as const;

export const SCRIPT_EXTS = Object.keys(SCRIPT_LOADERS);

function parseEntryPoint(mount: string, path: string): EntryPoint {
  const ext = extname(path);

  let name = mount;
  if (name === '.') {
    name = 'index';
  } else if (name.startsWith('./')) {
    name = name.slice(2);
  }

  // Script entry points can't have slashes because we create backward-compat
  // directories for them. Non-script files (like CSS) can have nested paths.
  if (name.includes('/') && SCRIPT_EXTS.includes(ext)) {
    throw new Error(`Mount point '${mount}' may not contain multiple slashes`);
  }

  return { mount, path, name, ext };
}

export function readEntryPoints(
  pkg: BackstagePackageJson,
  role = parseBuildScript(pkg.scripts?.build)?.role ?? pkg.backstage?.role,
): Array<EntryPoint> {
  const exp = pkg.exports;
  if (typeof exp === 'string') {
    return [defaultIndex];
  } else if (exp && typeof exp === 'object' && !Array.isArray(exp)) {
    const entryPoints = new Array<EntryPoint>();

    for (const mount of Object.keys(exp)) {
      const path = exp[mount];
      if (typeof path !== 'string') {
        throw new Error(
          `Exports field value must be a string, got '${JSON.stringify(path)}'`,
        );
      }

      // Setting the EXPERIMENTAL_TRIM_NEXT_ENTRY flag will remove any `./next` entry points
      if (process.env.EXPERIMENTAL_TRIM_NEXT_ENTRY && mount === './next') {
        continue;
      }

      entryPoints.push(parseEntryPoint(mount, path));
    }

    return entryPoints;
  }

  // Backend and CLI manifests can point to runtime files in dist.
  if (role === 'backend' || role === 'cli') {
    return [defaultIndex];
  }

  const entry = pkg.module || pkg.main;
  if (!entry) {
    return [defaultIndex];
  }
  const root = parseEntryPoint('.', entry);
  if (!SCRIPT_EXTS.includes(root.ext) || /\.d\.[cm]?ts$/.test(entry)) {
    const field = pkg.module ? 'module' : 'main';
    throw new Error(
      `Invalid ${field} entry '${entry}' in ${pkg.name}. ` +
        `Specify a source file with an explicit extension (${SCRIPT_EXTS.join(
          ', ',
        )}).`,
    );
  }
  return [root];
}
