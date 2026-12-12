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

import { expect, request as apiRequest, test } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const catalogUrl = process.env.CATALOG_FILE_E2E_URL ?? 'http://localhost:7007';

test.describe('catalog file locations', () => {
  let root: string;
  let token: string;
  let testAccessToken: string;
  let relativeFile: string | undefined;
  let relativeTarget: string;

  test.beforeAll(async () => {
    const configuredToken = process.env.CATALOG_FILE_E2E_TOKEN;
    if (!configuredToken) {
      throw new Error('Missing catalog file E2E token');
    }
    testAccessToken = configuredToken;
    const auth = await apiRequest.newContext();
    try {
      const response = await auth.post(`${catalogUrl}/api/auth/guest/refresh`);
      expect(response.status(), await response.text()).toBe(200);
      const session = await response.json();
      token = session.backstageIdentity.token;
      expect(token).toBeTruthy();
    } finally {
      await auth.dispose();
    }

    root = await fs.mkdtemp(path.join(os.tmpdir(), 'catalog-file-e2e-'));
    const component = (name: string) => `apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: ${name}
spec:
  type: service
  lifecycle: experimental
  owner: team-a
`;
    await fs.mkdir(path.join(root, 'base', 'dir'), { recursive: true });
    await fs.mkdir(path.join(root, 'base', '.hiddenDir'));
    await fs.writeFile(
      path.join(root, 'base', 'component.yaml'),
      component('component'),
    );
    await fs.writeFile(
      path.join(root, 'base', 'dir', 'api.yaml'),
      component('api'),
    );
    await fs.writeFile(
      path.join(root, 'base', 'dir', 'extra.yml'),
      component('extra'),
    );
    await fs.writeFile(
      path.join(root, 'base', '.hidden.yaml'),
      component('hidden'),
    );
    await fs.writeFile(
      path.join(root, 'base', '.hiddenDir', 'inner.yaml'),
      component('hidden-inner'),
    );
    await fs.mkdir(path.join(root, 'real', 'nested'), {
      recursive: true,
    });
    await fs.writeFile(
      path.join(root, 'real', 'a.yaml'),
      component('linked-a'),
    );
    await fs.writeFile(
      path.join(root, 'real', 'nested', 'b.yaml'),
      component('linked-b'),
    );
    await fs.mkdir(path.join(root, 'link-dir'));
    await fs.mkdir(path.join(root, 'link-file'));
    await fs.mkdir(path.join(root, 'broken'));
    await fs.mkdir(path.join(root, 'special'));
    await fs.symlink(
      path.join(root, 'real'),
      path.join(root, 'link-dir', 'linkDir'),
      'dir',
    );
    await fs.symlink(
      path.join(root, 'real', 'a.yaml'),
      path.join(root, 'link-file', 'linkFile.yaml'),
      'file',
    );
    await fs.symlink(
      'missing.yaml',
      path.join(root, 'broken', 'broken.yaml'),
      'file',
    );
    await fs.writeFile(
      path.join(root, 'special', 'optional.yaml'),
      `apiVersion: backstage.io/v1alpha1
kind: Location
metadata:
  name: optional-missing
spec:
  type: file
  target: ./*.nomatch
  presence: optional
`,
    );
    await fs.writeFile(
      path.join(root, 'special', 'relative.yaml'),
      `apiVersion: backstage.io/v1alpha1
kind: Location
metadata:
  name: relative-location
spec:
  type: file
  target: ../base/dir/*.yaml
`,
    );
    const relativePrefix = path.basename(root);
    const file = path.join(
      process.env.CATALOG_FILE_E2E_BACKEND_DIR ?? process.cwd(),
      `${relativePrefix}-relative.yaml`,
    );
    await fs.writeFile(file, component('relative-target'), { flag: 'wx' });
    relativeFile = file;
    relativeTarget = `${relativePrefix}-*.yaml`;
  });

  test.afterAll(async () => {
    if (relativeFile) {
      await fs.rm(relativeFile);
    }
    if (root) {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test('requires the test access token for location registration', async ({
    request,
  }) => {
    const response = await request.post(
      `${catalogUrl}/api/catalog/locations?dryRun=true`,
      {
        headers: { Authorization: `Bearer ${token}` },
        data: { type: 'file', target: path.join(root, 'base/component.yaml') },
      },
    );
    expect(response.status()).toBe(403);
  });

  test('relative target', async ({ request }) => {
    const response = await request.post(
      `${catalogUrl}/api/catalog/locations?dryRun=true`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-catalog-file-e2e-token': testAccessToken,
        },
        data: { type: 'file', target: relativeTarget },
      },
    );
    expect(response.status(), await response.text()).toBe(201);
    const result = await response.json();
    expect(
      result.entities
        .filter((entity: { kind: string }) => entity.kind === 'Component')
        .map((entity: { metadata: { name: string } }) => entity.metadata.name),
    ).toEqual(['relative-target']);
  });

  const cases: Array<[string, string, string[]]> = [
    ['literal path', 'base/component.yaml', ['component']],
    ['single star', 'base/c*.yaml', ['component']],
    ['star in a directory', 'base/dir/*.yaml', ['api']],
    ['recursive glob', 'base/**/*.yaml', ['api', 'component']],
    ['globstar in the middle', 'base/**/api.yaml', ['api']],
    ['brace expansion', 'base/**/*.{yaml,yml}', ['api', 'component', 'extra']],
    ['question mark', 'base/compon?nt.yaml', ['component']],
    ['character class', 'base/[c]omponent.yaml', ['component']],
    ['negated character class', 'base/[!x]omponent.yaml', ['component']],
    ['extglob alternatives', 'base/@(component|other).yaml', ['component']],
    ['extglob negation', 'base/!(api).yaml', ['component']],
    ['explicit dotfile', 'base/.*.yaml', ['hidden']],
    [
      'literal path into dot directory',
      'base/.hiddenDir/inner.yaml',
      ['hidden-inner'],
    ],
    [
      'relative location',
      'special/relative.yaml',
      ['api', 'relative-location'],
    ],
    [
      'optional missing location',
      'special/optional.yaml',
      ['optional-missing'],
    ],
    ['symlinked file', 'link-file/*.yaml', ['linked-a']],
    [
      'literal path through symlinked directory',
      'link-dir/linkDir/a.yaml',
      ['linked-a'],
    ],
    ['literal symlinked directory', 'link-dir/linkDir/*.yaml', ['linked-a']],
    ['recursive symlinked directory', 'link-dir/**/*.yaml', ['linked-a']],
  ];

  cases.forEach(([name, pattern, expected]) => {
    test(name, async ({ request }) => {
      const response = await request.post(
        `${catalogUrl}/api/catalog/locations?dryRun=true`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'x-catalog-file-e2e-token': testAccessToken,
          },
          data: { type: 'file', target: path.join(root, pattern) },
        },
      );
      expect(response.status(), await response.text()).toBe(201);
      const result = await response.json();
      const names = result.entities
        .filter((entity: { kind: string }) =>
          ['Component', 'Location'].includes(entity.kind),
        )
        .map((entity: { metadata: { name: string } }) => entity.metadata.name)
        .filter((entityName: string) => !entityName.startsWith('generated-'))
        .sort();
      expect(names).toEqual(expected.toSorted());
    });
  });

  const errorCases = [
    ['missing file', 'base/missing.yaml', 'does not exist'],
    ['unmatched glob', 'base/*.nomatch', 'does not exist'],
    ['directory', 'base/dir', 'could not be read'],
    ['broken symlink', 'broken/*.yaml', 'ENOENT'],
  ];
  errorCases.forEach(([name, pattern, message]) => {
    test(name, async ({ request }) => {
      const response = await request.post(
        `${catalogUrl}/api/catalog/locations?dryRun=true`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'x-catalog-file-e2e-token': testAccessToken,
          },
          data: { type: 'file', target: path.join(root, pattern) },
        },
      );
      expect(response.status(), await response.text()).toBe(400);
      expect(await response.text()).toContain(message);
    });
  });
});
