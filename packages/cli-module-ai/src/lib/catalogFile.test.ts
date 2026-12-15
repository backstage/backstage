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

const mockGetOriginUrl = jest.fn();
const mockGetDefaultBranch = jest.fn();
jest.mock('./gitRemote', () => ({
  ...jest.requireActual('./gitRemote'),
  getOriginUrl: (...args: unknown[]) => mockGetOriginUrl(...args),
  getDefaultBranch: (...args: unknown[]) => mockGetDefaultBranch(...args),
}));

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Entity } from '@backstage/catalog-model';
import type { CatalogReader } from './catalogClient';
import { findComponentInCatalogFile } from './catalogFile';

const repoUrl = 'https://github.acme.com/acme/mono';

const entity = (name: string, managedBy?: string): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name,
    namespace: 'default',
    annotations: managedBy
      ? { 'backstage.io/managed-by-location': managedBy }
      : {},
  },
  spec: {},
});

const catalogFile = (...names: string[]) =>
  names
    .map(
      name =>
        `apiVersion: backstage.io/v1alpha1\nkind: Component\nmetadata:\n  name: ${name}\nspec:\n  type: service\n`,
    )
    .join('---\n');

describe('findComponentInCatalogFile', () => {
  let root: string;
  const getEntityByRef = jest.fn();
  const catalog = { getEntityByRef } as unknown as CatalogReader;
  const write = (file: string, content: string) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  };

  beforeEach(() => {
    jest.resetAllMocks();
    root = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'cli-module-ai-')),
    );
    mockGetOriginUrl.mockResolvedValue('git@github.acme.com:acme/mono.git');
    mockGetDefaultBranch.mockResolvedValue('main');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('reads the Component of the nearest catalog file and checks where it was registered from', async () => {
    // the nearest catalog file wins over ones further up, and other kinds are ignored
    write('catalog-info.yaml', catalogFile('root'));
    write(
      'svc/catalog-info.yaml',
      `apiVersion: backstage.io/v1alpha1\nkind: System\nmetadata:\n  name: sys\n---\n${catalogFile(
        'svc',
      )}`,
    );
    fs.mkdirSync(path.join(root, 'svc/src/deep'), { recursive: true });
    getEntityByRef.mockResolvedValue(
      entity('svc', `url:${repoUrl}/blob/main/svc/catalog-info.yaml`),
    );
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'svc/src/deep'),
        repoRoot: root,
        catalog,
      }),
    ).resolves.toMatchObject({ metadata: { name: 'svc' } });
    expect(getEntityByRef).toHaveBeenCalledWith('component:default/svc');

    // a tree location is accepted too, and the catalog file at the repo root has no folder
    getEntityByRef.mockResolvedValue(
      entity('root', `url:${repoUrl}/tree/main/catalog-info.yaml`),
    );
    await expect(
      findComponentInCatalogFile({ cwd: root, repoRoot: root, catalog }),
    ).resolves.toMatchObject({ metadata: { name: 'root' } });
    expect(getEntityByRef).toHaveBeenLastCalledWith('component:default/root');

    // GitLab locations and percent-encoded paths are accepted too
    write('my service/catalog-info.yaml', catalogFile('spaced'));
    mockGetDefaultBranch.mockResolvedValue('feat/x');
    for (const location of [
      `url:${repoUrl}/-/blob/feat/x/my service/catalog-info.yaml`,
      `url:${repoUrl}/-/tree/feat/x/my%20service/catalog-info.yaml`,
      `url:${repoUrl}/blob/feat%2Fx/my%20service/catalog-info.yaml`,
    ]) {
      getEntityByRef.mockResolvedValue(entity('spaced', location));
      await expect(
        findComponentInCatalogFile({
          cwd: path.join(root, 'my service'),
          repoRoot: root,
          catalog,
        }),
      ).resolves.toMatchObject({ metadata: { name: 'spaced' } });
    }
    // a literal percent escape in a folder name is not decoded a second time
    write('service%20one/catalog-info.yaml', catalogFile('literal'));
    getEntityByRef.mockResolvedValue(
      entity(
        'literal',
        `url:${repoUrl}/blob/feat/x/service%2520one/catalog-info.yaml`,
      ),
    );
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'service%20one'),
        repoRoot: root,
        catalog,
      }),
    ).resolves.toMatchObject({ metadata: { name: 'literal' } });
    getEntityByRef.mockResolvedValue(
      entity(
        'literal',
        `url:${repoUrl}/blob/feat/x/service one/catalog-info.yaml`,
      ),
    );
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'service%20one'),
        repoRoot: root,
        catalog,
      }),
    ).rejects.toThrow(/was not registered from/);
    mockGetDefaultBranch.mockResolvedValue('main');

    // an encoded slash does not move the boundary between the branch and the path
    write('svc/catalog-info.yaml', catalogFile('svc'));
    getEntityByRef.mockResolvedValue(
      entity('svc', `url:${repoUrl}/-/blob/main%2Fsvc/catalog-info.yaml`),
    );
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'svc'),
        repoRoot: root,
        catalog,
      }),
    ).rejects.toThrow(/was not registered from/);
    getEntityByRef.mockResolvedValue(
      entity('svc', `url:${repoUrl}/-/blob/main/svc/catalog-info.yaml`),
    );
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'svc'),
        repoRoot: root,
        catalog,
      }),
    ).resolves.toMatchObject({ metadata: { name: 'svc' } });

    // fails, pointing at --entity, when no catalog file or not exactly one Component is found
    fs.mkdirSync(path.join(root, 'empty'));
    fs.rmSync(path.join(root, 'catalog-info.yaml'));
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'empty'),
        repoRoot: root,
        catalog,
      }),
    ).rejects.toThrow(/No catalog-info.yaml found.*--entity/);
    write('many/catalog-info.yaml', catalogFile('a', 'b'));
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'many'),
        repoRoot: root,
        catalog,
      }),
    ).rejects.toThrow(/declares 2 Components.*--entity/);
    write('none/catalog-info.yaml', 'kind: System\nmetadata:\n  name: s\n');
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'none'),
        repoRoot: root,
        catalog,
      }),
    ).rejects.toThrow(/declares 0 Components.*--entity/);
    write(
      'bad/catalog-info.yaml',
      'apiVersion: backstage.io/v1alpha1\nkind: Component\nmetadata:\n  name: [unclosed\n',
    );
    const yamlError = await findComponentInCatalogFile({
      cwd: path.join(root, 'bad'),
      repoRoot: root,
      catalog,
    }).catch(error => error);
    expect(yamlError.message).toContain(
      `${path.join(root, 'bad', 'catalog-info.yaml')} is not valid YAML`,
    );
    expect(yamlError.message.length).toBeGreaterThan(
      `${path.join(root, 'bad', 'catalog-info.yaml')} is not valid YAML: `
        .length,
    );
    await expect(
      findComponentInCatalogFile({ cwd: root, repoRoot: undefined, catalog }),
    ).rejects.toThrow(/Not inside a git repository.*--entity/);

    // fails when the catalog does not have the component
    getEntityByRef.mockResolvedValue(undefined);
    await expect(
      findComponentInCatalogFile({
        cwd: path.join(root, 'svc'),
        repoRoot: root,
        catalog,
      }),
    ).rejects.toThrow(/component:default\/svc.*not found in the catalog/);

    // fails unless the catalog read the component from this file on the default branch of this repo
    const wrong = [
      undefined,
      `url:${repoUrl}/blob/dev/svc/catalog-info.yaml`,
      `url:${repoUrl}/blob/main/other/catalog-info.yaml`,
      `url:https://github.acme.com/acme/other/blob/main/svc/catalog-info.yaml`,
      `url:${repoUrl}/blob/main/svc/catalog-info.yaml/extra`,
      `file:${root}/svc/catalog-info.yaml`,
    ];
    for (const location of wrong) {
      getEntityByRef.mockResolvedValue(entity('svc', location));
      const error = await findComponentInCatalogFile({
        cwd: path.join(root, 'svc'),
        repoRoot: root,
        catalog,
      }).then(
        () => undefined,
        e => e as Error,
      );
      expect(error?.message).toContain(
        `was not registered from svc/catalog-info.yaml on the main branch of ${repoUrl}`,
      );
      expect(error?.message).toContain('--entity');
    }
  });
});
