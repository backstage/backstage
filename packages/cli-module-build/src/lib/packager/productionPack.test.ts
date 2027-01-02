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

import { createMockDirectory } from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import { buildPackage, Output } from '../builder';
import npmPackList from 'npm-packlist';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import {
  compilePackageConfigSchemas,
  derivePackageEngines,
  productionPack,
  revertProductionPack,
} from './productionPack';

jest.setTimeout(30_000);

describe('productionPack', () => {
  const mockDir = createMockDirectory();
  const originalDir = process.cwd();
  overrideTargetPaths(mockDir.path);

  afterEach(() => {
    process.chdir(originalDir);
    mockDir.clear();
  });

  const packageJson = {
    name: 'test-package',
    version: '1.0.0',
    files: ['config.d.ts'],
    configSchema: 'config.d.ts',
  };
  const configSchema = {
    type: 'object',
    properties: { value: { type: 'string' } },
  };
  const compiledConfigSchema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    ...configSchema,
  };

  it.each([
    'src/index.tsx',
    'src/plugin.ts',
    'src/plugin.js',
    'src/plugin.jsx',
  ])(
    'builds and packs %s as the root entry without adding exports',
    async main => {
      const packageDir = mockDir.resolve('package');
      const manifest = {
        name: 'test-package',
        version: '1.0.0',
        main,
        types: main,
        files: ['dist'],
      };
      mockDir.setContent({
        'package/package.json': JSON.stringify(manifest),
        [`package/${main}`]: 'export const value = 42;',
        [`dist-types/package/${main.replace(/\.[^.]+$/, '.d.ts')}`]:
          'export declare const value: number;',
      });
      await buildPackage({
        targetDir: packageDir,
        packageJson: manifest,
        outputs: new Set([Output.cjs, Output.esm, Output.types]),
        workspacePackages: [],
      });
      await productionPack({
        packageDir,
        targetDir: mockDir.resolve('target'),
      });
      const packed = await fs.readJson(mockDir.resolve('target/package.json'));
      expect(packed).toMatchObject({
        main: './dist/index.cjs.js',
        module: './dist/index.esm.js',
        types: './dist/index.d.ts',
      });
      expect(packed.exports).toBeUndefined();
      for (const file of [packed.main, packed.module, packed.types]) {
        expect(
          await fs.readFile(mockDir.resolve('target', file), 'utf8'),
        ).toContain('value');
      }
    },
  );

  it('should replace TypeScript schemas in dist packages', async () => {
    mockDir.setContent({
      package: {
        'package.json': JSON.stringify(packageJson),
        'config.d.ts': 'export interface Config { value?: string }',
      },
    });

    await productionPack({
      packageDir: mockDir.resolve('package'),
      targetDir: mockDir.resolve('target'),
      configSchema,
    });

    expect(mockDir.content({ path: 'target', shouldReadAsText: true })).toEqual(
      {
        'package.json': `${JSON.stringify(
          {
            ...packageJson,
            files: ['config.schema.json'],
            configSchema: 'config.schema.json',
          },
          null,
          2,
        )}\n`,
        'config.schema.json': `${JSON.stringify(configSchema, null, 2)}\n`,
      },
    );
    expect(mockDir.content({ path: 'package' })).toEqual({
      'package.json': JSON.stringify(packageJson),
      'config.d.ts': 'export interface Config { value?: string }',
    });
  });

  it('resolves catalog ranges only when given Yarn catalogs', async () => {
    const withCatalog = {
      name: 'test-package',
      version: '1.0.0',
      dependencies: {
        '@remixicon/react': 'catalog:',
        '@backstage/types': 'workspace:^',
      },
    };
    mockDir.setContent({
      package: { 'package.json': JSON.stringify(withCatalog) },
    });

    await productionPack({
      packageDir: mockDir.resolve('package'),
      targetDir: mockDir.resolve('plain'),
    });
    await productionPack({
      packageDir: mockDir.resolve('package'),
      targetDir: mockDir.resolve('resolved'),
      loadYarnCatalogs: async () => ({
        '': { '@remixicon/react': '>=4.6.0 <4.9.0' },
      }),
    });

    await expect(
      fs.readJson(mockDir.resolve('plain/package.json')),
    ).resolves.toMatchObject({ dependencies: withCatalog.dependencies });
    await expect(
      fs.readJson(mockDir.resolve('resolved/package.json')),
    ).resolves.toMatchObject({
      dependencies: {
        '@remixicon/react': '>=4.6.0 <4.9.0',
        '@backstage/types': 'workspace:^',
      },
    });
    expect(mockDir.content({ path: 'package' })).toEqual({
      'package.json': JSON.stringify(withCatalog),
    });
  });

  it('should add the generated schema to the package files', async () => {
    mockDir.setContent({
      package: {
        'package.json': JSON.stringify({
          ...packageJson,
          files: ['README.md'],
        }),
        'README.md': 'test package',
        'config.d.ts': 'export interface Config { value?: string }',
      },
    });

    await productionPack({
      packageDir: mockDir.resolve('package'),
      targetDir: mockDir.resolve('target'),
      configSchema,
    });

    const packedContent = mockDir.content({
      path: 'target',
      shouldReadAsText: true,
    }) as Record<string, string>;
    const packedPackage = JSON.parse(packedContent['package.json']);
    expect(packedPackage.files).toEqual(['README.md', 'config.schema.json']);
    expect(packedContent['config.schema.json']).toBeDefined();
  });

  it('should inherit engines from the root for Node.js packages that do not declare their own', async () => {
    expect(
      derivePackageEngines({ node: '^24.15.0 || ^26.13.0', npm: '>=10' }),
    ).toEqual({ node: '^24.15.0 || >=26.13.0', npm: '>=10' });
    expect(derivePackageEngines({ node: '^26.13.0 || ^24.15.0' })).toEqual({
      node: '>=26.13.0 || ^24.15.0',
    });
    // Partial versions and a space after the caret are widened too
    expect(derivePackageEngines({ node: '^24 || ^26' })).toEqual({
      node: '^24 || >=26',
    });
    expect(derivePackageEngines({ node: '^24.15.0 || ^ 26.13' })).toEqual({
      node: '^24.15.0 || >=26.13',
    });
    // Already open ended at the highest major, so left as is
    expect(derivePackageEngines({ node: '^24.15.0 || >=26.13.0' })).toEqual({
      node: '^24.15.0 || >=26.13.0',
    });
    expect(derivePackageEngines({ node: '^24.15.0 || 26.x' })).toEqual({
      node: '^24.15.0 || 26.x',
    });
    expect(derivePackageEngines({ node: '>=22 <27' })).toEqual({
      node: '>=22 <27',
    });

    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'root',
        engines: { node: '^24.15.0 || ^26.13.0' },
      }),
      inherits: {
        'package.json': JSON.stringify({ name: 'inherits', version: '1.0.0' }),
      },
      own: {
        'package.json': JSON.stringify({
          name: 'own',
          version: '1.0.0',
          engines: { node: '>=20' },
        }),
      },
      'opt-out': {
        'package.json': JSON.stringify({
          name: 'opt-out',
          version: '1.0.0',
          engines: {},
        }),
      },
      frontend: {
        'package.json': JSON.stringify({
          name: 'frontend',
          version: '1.0.0',
          backstage: { role: 'frontend-plugin' },
        }),
      },
      backend: {
        'package.json': JSON.stringify({
          name: 'backend',
          version: '1.0.0',
          backstage: { role: 'backend-plugin' },
        }),
      },
    });

    await productionPack({
      packageDir: mockDir.resolve('inherits'),
      targetDir: mockDir.resolve('target-inherits'),
    });
    for (const name of ['own', 'opt-out', 'frontend', 'backend']) {
      await productionPack({
        packageDir: mockDir.resolve(name),
        targetDir: mockDir.resolve(`target-${name}`),
      });
    }

    const read = (dir: string) =>
      JSON.parse(
        (
          mockDir.content({ path: dir, shouldReadAsText: true }) as Record<
            string,
            string
          >
        )['package.json'],
      );
    expect(read('target-inherits').engines).toEqual({
      node: '^24.15.0 || >=26.13.0',
    });
    expect(read('target-own').engines).toEqual({ node: '>=20' });
    expect(read('target-opt-out')).not.toHaveProperty('engines');
    expect(read('target-frontend')).not.toHaveProperty('engines');
    expect(read('target-backend').engines).toEqual({
      node: '^24.15.0 || >=26.13.0',
    });

    // The root is the one of the Backstage installation, which can be a
    // subdirectory of the workspace
    mockDir.addContent({
      'apps/backstage/package.json': JSON.stringify({
        name: 'installation',
        engines: { node: '^26.13.0' },
      }),
      'apps/backstage/plugins/nested/package.json': JSON.stringify({
        name: 'nested',
        version: '1.0.0',
      }),
    });
    overrideTargetPaths({
      dir: mockDir.resolve('apps/backstage/plugins/nested'),
      workspaceRootDir: mockDir.path,
      installationRootDir: mockDir.resolve('apps/backstage'),
    });
    try {
      await productionPack({
        packageDir: mockDir.resolve('apps/backstage/plugins/nested'),
        targetDir: mockDir.resolve('target-nested'),
      });
    } finally {
      overrideTargetPaths(mockDir.path);
    }
    expect(read('target-nested').engines).toEqual({ node: '>=26.13.0' });
  });

  it('should restore TypeScript schemas after packing for publishing', async () => {
    mockDir.setContent({
      package: {
        'package.json': JSON.stringify(packageJson),
        'config.d.ts': 'export interface Config { value?: string }',
      },
    });
    process.chdir(mockDir.resolve('package'));

    await productionPack({ packageDir: mockDir.resolve('package') });

    expect(await mockDir.content({ shouldReadAsText: true })).toEqual({
      package: {
        'config.d.ts': 'export interface Config { value?: string }',
        'config.schema.json': `${JSON.stringify(
          compiledConfigSchema,
          null,
          2,
        )}\n`,
        'package.json': `${JSON.stringify(
          {
            ...packageJson,
            files: ['config.schema.json'],
            configSchema: 'config.schema.json',
          },
          null,
          2,
        )}\n`,
        'package.json-prepack': JSON.stringify(packageJson),
      },
    });
    await expect(
      npmPackList({ path: mockDir.resolve('package') }),
    ).resolves.toEqual(['config.schema.json', 'package.json']);

    await revertProductionPack(mockDir.resolve('package'));

    expect(await mockDir.content()).toEqual({
      package: {
        'package.json': JSON.stringify(packageJson),
        'config.d.ts': 'export interface Config { value?: string }',
      },
    });
  });

  it('should compile multiple package schemas together', async () => {
    mockDir.setContent({
      a: {
        'package.json': JSON.stringify({
          ...packageJson,
          name: 'a',
        }),
        'config.d.ts': 'export interface Config { a?: string }',
      },
      b: {
        'package.json': JSON.stringify({
          ...packageJson,
          name: 'b',
        }),
        'config.d.ts': 'export interface Config { b?: number }',
      },
    });
    process.chdir(mockDir.path);

    const schemas = await compilePackageConfigSchemas([
      {
        name: 'a',
        dir: mockDir.resolve('a'),
        packageJson: { ...packageJson, name: 'a' },
      },
      {
        name: 'b',
        dir: mockDir.resolve('b'),
        packageJson: { ...packageJson, name: 'b' },
      },
    ]);

    expect(schemas.get('a')).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: { a: { type: 'string' } },
    });
    expect(schemas.get('b')).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: { b: { type: 'number' } },
    });
  });

  it('should reject invalid TypeScript schemas during package preparation', async () => {
    mockDir.setContent({
      package: {
        'package.json': JSON.stringify(packageJson),
        'config.d.ts': `
          import { Missing } from './missing';
          export interface Config { value?: Missing }
        `,
      },
    });
    process.chdir(mockDir.path);

    await expect(
      compilePackageConfigSchemas([
        {
          name: packageJson.name,
          dir: mockDir.resolve('package'),
          packageJson,
        },
      ]),
    ).rejects.toThrow("Cannot find module './missing'");
  });

  it('should handle invalid TypeScript schemas when preparing a bundle', async () => {
    mockDir.setContent({
      package: {
        'package.json': JSON.stringify(packageJson),
        'config.d.ts': `
          export interface Config { value?: Missing }
        `,
      },
    });
    process.chdir(mockDir.path);

    const onSchemaError = jest.fn();
    const schemas = await compilePackageConfigSchemas(
      [
        {
          name: packageJson.name,
          dir: mockDir.resolve('package'),
          packageJson,
        },
      ],
      { onSchemaError },
    );

    expect(onSchemaError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining("Cannot find name 'Missing'"),
      }),
    );
    expect(schemas.get(packageJson.name)).toEqual({
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: { value: {} },
    });
  });
});
