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
import {
  createYarnCatalogLoader,
  readYarnCatalogs,
  resolveYarnCatalogRanges,
} from './yarnCatalogs';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  runOutput: jest.fn(),
}));

const mockRunOutput = jest.mocked(runOutput);

function mockConfig(catalog: unknown, catalogs: unknown) {
  mockRunOutput.mockImplementation(async ([, , , key]) => {
    const value = key === 'catalog' ? catalog : catalogs;
    return value === undefined ? 'undefined' : JSON.stringify(value);
  });
}

describe('yarnCatalogs', () => {
  afterEach(() => {
    mockRunOutput.mockReset();
  });

  it('reads the effective catalogs, keeping the unnamed and default catalogs apart', async () => {
    mockConfig({ react: '18' }, { default: { react: '^19' } });
    await expect(readYarnCatalogs('/root')).resolves.toEqual({
      '': { react: '18' },
      default: { react: '^19' },
    });
    expect(mockRunOutput).toHaveBeenCalledWith(
      ['yarn', 'config', 'get', 'catalogs', '--json'],
      { cwd: '/root' },
    );

    mockConfig(undefined, undefined);
    await expect(readYarnCatalogs('/root')).resolves.toEqual({ '': {} });
  });

  it('reads catalogs once, and only for manifests that use them', async () => {
    mockConfig({ foo: '^1' }, undefined);
    const load = createYarnCatalogLoader('/root');
    await expect(load({ dependencies: { foo: '^1' } })).resolves.toBe(
      undefined,
    );
    expect(mockRunOutput).not.toHaveBeenCalled();

    const pkg = { optionalDependencies: { foo: 'catalog:' } };
    const [a, b] = await Promise.all([load(pkg), load(pkg)]);
    expect(a).toEqual({ '': { foo: '^1' } });
    expect(b).toBe(a);
    expect(mockRunOutput).toHaveBeenCalledTimes(2);
  });

  it('resolves catalog ranges without changing other protocols', () => {
    const catalogs = {
      '': { '@remixicon/react': '>=4.6.0 <4.9.0', react: '^18.0.0' },
      default: { react: '^19.0.0' },
      testing: { '@testing-library/react': '^16.0.0' },
    };
    const packageJson = {
      name: 'pkg',
      dependencies: {
        '@remixicon/react': 'catalog:',
        '@backstage/core-plugin-api': 'workspace:^',
        lodash: '^4.17.21',
      },
      devDependencies: {
        '@testing-library/react': 'catalog:testing',
        react: 'catalog:default',
      },
      peerDependencies: { react: 'catalog:' },
    };
    expect(resolveYarnCatalogRanges(packageJson, catalogs)).toBe(true);
    expect(packageJson).toEqual({
      name: 'pkg',
      dependencies: {
        '@remixicon/react': '>=4.6.0 <4.9.0',
        '@backstage/core-plugin-api': 'workspace:^',
        lodash: '^4.17.21',
      },
      devDependencies: {
        '@testing-library/react': '^16.0.0',
        react: '^19.0.0',
      },
      peerDependencies: { react: '^18.0.0' },
    });

    const missing = { name: 'pkg', dependencies: { missing: 'catalog:' } };
    expect(() => resolveYarnCatalogRanges(missing, catalogs)).toThrow(
      "Unable to resolve 'missing@catalog:' in pkg, the unnamed catalog has no entry for it",
    );
    const inherited = {
      name: 'pkg',
      dependencies: { constructor: 'catalog:' },
    };
    expect(() => resolveYarnCatalogRanges(inherited, { '': {} })).toThrow(
      'the unnamed catalog has no entry for it',
    );
    const local = { name: 'pkg', dependencies: { foo: 'catalog:local' } };
    expect(() =>
      resolveYarnCatalogRanges(local, {
        local: { foo: 'file:./vendor/foo.tgz' },
      }),
    ).toThrow('local catalog ranges such as');
    expect(() =>
      resolveYarnCatalogRanges(local, {
        local: { foo: 'exec:./scripts/foo.js' },
      }),
    ).toThrow("local catalog ranges such as 'exec:./scripts/foo.js'");
  });
});
