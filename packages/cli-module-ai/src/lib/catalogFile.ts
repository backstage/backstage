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
import path from 'node:path';
import { parseAllDocuments } from 'yaml';
import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import type { CatalogReader } from './catalogClient';
import { escapeControl } from './escape';
import { getDefaultBranch, getOriginUrl, repoUrlFromRemote } from './gitRemote';

const CATALOG_FILE = 'catalog-info.yaml';
const MANAGED_BY_LOCATION = 'backstage.io/managed-by-location';

/**
 * Decodes percent-encoded segments of a registered location, so that it can be
 * compared with the literal paths and branch names from the checkout.
 */
function decodeLocation(location: string): string {
  return location
    .split('/')
    .map(segment => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join('/');
}

/** Finds the nearest catalog file from a folder up to the repository root. */
function findCatalogFile(cwd: string, repoRoot: string): string | undefined {
  const root = fs.realpathSync(repoRoot);
  let dir = fs.realpathSync(cwd);
  for (;;) {
    const file = path.join(dir, CATALOG_FILE);
    if (fs.existsSync(file)) {
      return file;
    }
    if (dir === root || path.dirname(dir) === dir) {
      return undefined;
    }
    dir = path.dirname(dir);
  }
}

/**
 * Finds the component that the current folder belongs to, from the nearest
 * `catalog-info.yaml` between the current folder and the repository root. The
 * file must declare exactly one Component, which is then read from the
 * catalog. The catalog entity must have been registered from that same file
 * on the default branch of the `origin` remote, so that a component cannot be
 * picked up from a file that is not in this repository.
 */
export async function findComponentInCatalogFile(options: {
  cwd: string;
  repoRoot: string | undefined;
  catalog: CatalogReader;
}): Promise<Entity> {
  const { cwd, repoRoot, catalog } = options;
  if (!repoRoot) {
    throw new Error(
      'Not inside a git repository. Run from inside one, or use --entity to select the component.',
    );
  }
  const file = findCatalogFile(cwd, repoRoot);
  if (!file) {
    throw new Error(
      `No ${CATALOG_FILE} found between ${escapeControl(
        cwd,
      )} and the repository root. Use --entity to select the component.`,
    );
  }

  const documents = parseAllDocuments(fs.readFileSync(file, 'utf8'));
  const invalid = documents.find(doc => doc.errors.length > 0);
  if (invalid) {
    throw new Error(
      `${escapeControl(file)} is not valid YAML: ${escapeControl(
        invalid.errors[0].message,
      )}`,
    );
  }
  const components = documents
    .map(doc => doc.toJS() as Entity | null)
    .filter(
      (doc): doc is Entity =>
        doc?.kind === 'Component' && Boolean(doc.metadata?.name),
    );
  if (components.length !== 1) {
    throw new Error(
      `${escapeControl(file)} declares ${
        components.length
      } Components, expected exactly one. Use --entity to select the component.`,
    );
  }
  const ref = stringifyEntityRef({
    kind: 'Component',
    namespace: components[0].metadata.namespace,
    name: components[0].metadata.name,
  });
  const entity = await catalog.getEntityByRef(ref);
  if (!entity) {
    throw new Error(
      `${escapeControl(ref)} from ${escapeControl(
        file,
      )} was not found in the catalog. Use --entity to select the component.`,
    );
  }

  const repoUrl = repoUrlFromRemote(await getOriginUrl(cwd));
  const branch = await getDefaultBranch(cwd);
  const relativePath = path
    .relative(fs.realpathSync(repoRoot), file)
    .split(path.sep)
    .join('/');
  // GitHub uses blob/tree, GitLab uses -/blob and -/tree.
  const expected = ['blob', 'tree', '-/blob', '-/tree'].map(
    kind => `url:${repoUrl}/${kind}/${branch}/${relativePath}`,
  );
  const actual = entity.metadata.annotations?.[MANAGED_BY_LOCATION];
  // Only the annotation is decoded, the expected values already hold the
  // literal names from the checkout.
  if (!actual || !expected.includes(decodeLocation(actual))) {
    throw new Error(
      `${escapeControl(ref)} was not registered from ${escapeControl(
        relativePath,
      )} on the ${escapeControl(branch)} branch of ${escapeControl(
        repoUrl,
      )}: its ${MANAGED_BY_LOCATION} is ${
        actual ? `"${escapeControl(actual)}"` : 'missing'
      }, expected "${escapeControl(
        expected[0],
      )}". Use --entity to select the component.`,
    );
  }
  return entity;
}
