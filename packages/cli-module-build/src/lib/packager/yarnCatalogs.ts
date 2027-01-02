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

import { runOutput } from '@backstage/cli-common';

/** The empty name denotes `catalog:`, distinct from `catalog:default`. */
export type YarnCatalogs = Record<string, Record<string, string>>;

const CATALOG_PROTOCOL = 'catalog:';

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
] as const;

type Manifest = { name?: string } & Partial<
  Record<(typeof DEPENDENCY_FIELDS)[number], Record<string, string>>
>;

/**
 * Reads the catalogs from Yarn's effective configuration, which takes care of
 * inherited rc files and environment variable substitution.
 */
export async function readYarnCatalogs(
  workspaceRootDir: string,
): Promise<YarnCatalogs> {
  const read = async (key: string) => {
    const output = await runOutput(['yarn', 'config', 'get', key, '--json'], {
      cwd: workspaceRootDir,
    });
    // Yarn prints the literal `undefined` for an absent setting
    return output === 'undefined' ? undefined : JSON.parse(output);
  };
  const [catalog, catalogs] = await Promise.all([
    read('catalog'),
    read('catalogs'),
  ]);
  return { ...catalogs, '': catalog ?? {} };
}

/** Reads the catalogs at most once, and only if a manifest uses them. */
export function createYarnCatalogLoader(workspaceRootDir: string) {
  let loading: Promise<YarnCatalogs> | undefined;
  return async (pkg: Manifest): Promise<YarnCatalogs | undefined> => {
    const usesCatalogs = DEPENDENCY_FIELDS.some(field =>
      Object.values(pkg[field] ?? {}).some(spec =>
        spec.startsWith(CATALOG_PROTOCOL),
      ),
    );
    if (!usesCatalogs) {
      return undefined;
    }
    loading ??= readYarnCatalogs(workspaceRootDir);
    return loading;
  };
}

// Yarn binds these to the root workspace when packing, which a plain
// replacement can't reproduce.
const LOCAL_RANGE_PATTERN = /^(?:file:|link:|portal:|patch:|exec:|\.{1,2}\/)/;

/**
 * Replaces `catalog:` ranges in a package.json object with the ranges from the
 * catalogs, as `yarn pack` does. A dist workspace doesn't carry the catalogs
 * of the source workspace, so the ranges must be resolved before it's
 * installed. Returns whether anything was replaced.
 */
export function resolveYarnCatalogRanges(
  packageJson: Manifest,
  catalogs: YarnCatalogs,
): boolean {
  let changed = false;
  for (const field of DEPENDENCY_FIELDS) {
    const deps = packageJson[field];
    if (!deps) {
      continue;
    }
    for (const [name, spec] of Object.entries(deps)) {
      if (!spec.startsWith(CATALOG_PROTOCOL)) {
        continue;
      }
      const catalogName = spec.slice(CATALOG_PROTOCOL.length);
      const catalogLabel = catalogName ? `'${catalogName}'` : 'unnamed';
      const where = `'${name}@${spec}' in ${
        packageJson.name ?? 'package.json'
      }`;
      const catalog = Object.hasOwn(catalogs, catalogName)
        ? catalogs[catalogName]
        : undefined;
      const range =
        catalog && Object.hasOwn(catalog, name) ? catalog[name] : undefined;
      if (!range) {
        throw new Error(
          `Unable to resolve ${where}, the ${catalogLabel} catalog has no entry for it`,
        );
      }
      if (LOCAL_RANGE_PATTERN.test(range)) {
        throw new Error(
          `Unable to resolve ${where}, local catalog ranges such as '${range}' are not supported in dist workspaces`,
        );
      }
      deps[name] = range;
      changed = true;
    }
  }
  return changed;
}
