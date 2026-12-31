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
import {
  MockDirectory,
  createMockDirectory,
} from '@backstage/backend-test-utils';
import * as runObj from '@backstage/cli-common';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import migrate, { migrateMovedPackages } from './migrate';
import { withLogCollector } from '@backstage/test-utils';
import fs from 'fs-extra';

// Remove log coloring to simplify log matching
jest.mock('chalk', () => ({
  red: (str: string) => str,
  blue: (str: string) => str,
  cyan: (str: string) => str,
  green: (str: string) => str,
  magenta: (str: string) => str,
  yellow: (str: string) => str,
}));

let mockDir: MockDirectory;
jest.mock('@backstage/cli-common', () => {
  const actual = jest.requireActual('@backstage/cli-common');
  return {
    ...actual,
    findPaths: () => ({
      resolveTargetRoot: (...args: string[]) => mockDir.resolve(...args),
      get targetDir() {
        return mockDir.path;
      },
    }),
    run: jest.fn().mockReturnValue({
      exitCode: null,
      waitForExit: jest.fn().mockResolvedValue(undefined),
    }),
  };
});

function expectLogsToMatch(receivedLogs: String[], expected: String[]): void {
  expect(receivedLogs.filter(Boolean).sort()).toEqual(expected.sort());
}

describe('versions:migrate', () => {
  mockDir = createMockDirectory();

  beforeEach(() => {
    overrideTargetPaths(mockDir.path);
    (runObj.run as jest.Mock).mockReturnValue({
      exitCode: null,
      waitForExit: jest.fn().mockResolvedValue(undefined),
    });
  });

  afterEach(() => {
    (runObj.run as jest.Mock).mockClear();
  });

  it('should bump to the moved version when the package is moved', async () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      node_modules: {
        '@backstage': {
          custom: {
            'package.json': JSON.stringify({
              name: '@backstage-extra/custom',
              version: '1.0.1',
              backstage: {
                moved: '@backstage-community/custom',
              },
            }),
          },
          'custom-two': {
            'package.json': JSON.stringify({
              name: '@backstage-extra/custom-two',
              version: '1.0.0',
              backstage: {
                moved: '@backstage-community/custom-two',
              },
            }),
          },
        },
      },
      packages: {
        a: {
          'package.json': JSON.stringify({
            name: 'a',
            dependencies: {
              '@backstage/core': '^1.0.5',
              '@backstage/custom': '^1.0.1',
              '@backstage/custom-two': '^1.0.0',
            },
          }),
        },
        b: {
          'package.json': JSON.stringify({
            name: 'b',
            dependencies: {
              '@backstage/core': '^1.0.3',
              '@backstage/theme': '^1.0.0',
              '@backstage/custom': '^1.1.0',
              '@backstage/custom-two': '^1.0.0',
            },
          }),
        },
      },
    });

    const { warn, log: logs } = await withLogCollector(async () => {
      await migrate({ args: [], info: { usage: 'test', name: 'test' } });
    });

    expectLogsToMatch(logs, [
      'Checking for moved packages to the @backstage-community namespace...',
      'Found a moved package @backstage/custom@^1.0.1 -> @backstage-community/custom in a (dependencies)',
      'Found a moved package @backstage/custom-two@^1.0.0 -> @backstage-community/custom-two in a (dependencies)',
      'Found a moved package @backstage/custom@^1.1.0 -> @backstage-community/custom in b (dependencies)',
      'Found a moved package @backstage/custom-two@^1.0.0 -> @backstage-community/custom-two in b (dependencies)',
    ]);

    expectLogsToMatch(warn, [
      'Could not find package.json for @backstage/core@^1.0.5 in a (dependencies)',
      'Could not find package.json for @backstage/core@^1.0.3 in b (dependencies)',
      'Could not find package.json for @backstage/theme@^1.0.0 in b (dependencies)',
    ]);

    expect(runObj.run).toHaveBeenCalledTimes(1);
    expect(runObj.run).toHaveBeenCalledWith(
      ['yarn', 'install'],
      expect.any(Object),
    );

    const packageA = await fs.readJson(
      mockDir.resolve('packages/a/package.json'),
    );

    expect(packageA).toEqual({
      name: 'a',
      dependencies: {
        '@backstage-community/custom': '^1.0.1',
        '@backstage-community/custom-two': '^1.0.0',
        '@backstage/core': '^1.0.5',
      },
    });
    const packageB = await fs.readJson(
      mockDir.resolve('packages/b/package.json'),
    );
    expect(packageB).toEqual({
      name: 'b',
      dependencies: {
        '@backstage-community/custom': '^1.1.0',
        '@backstage-community/custom-two': '^1.0.0',
        '@backstage/core': '^1.0.3',
        '@backstage/theme': '^1.0.0',
      },
    });
  });

  it('should leave catalog references alone when the catalogs cannot be read', async () => {
    const packageJson = JSON.stringify({
      name: 'a',
      dependencies: { '@backstage/custom': 'catalog:' },
    });
    const source = "import { x } from '@backstage/custom';";
    mockDir.setContent({
      'package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'yarn.lock': '',
      node_modules: {
        '@backstage': {
          custom: {
            'package.json': JSON.stringify({
              name: '@backstage/custom',
              version: '1.0.1',
              backstage: { moved: '@backstage-community/custom' },
            }),
          },
        },
      },
      packages: {
        a: { 'package.json': packageJson, src: { 'index.ts': source } },
      },
    });

    const { warn } = await withLogCollector(async () => {
      await expect(migrateMovedPackages()).resolves.toBe(false);
    });
    expect(warn).toEqual([
      'Skipping the moved package @backstage/custom in a (dependencies), since versions:migrate does not support catalogs with yarn',
    ]);
    await expect(
      fs.readFile(mockDir.resolve('packages/a/package.json'), 'utf8'),
    ).resolves.toBe(packageJson);
    await expect(
      fs.readFile(mockDir.resolve('packages/a/src/index.ts'), 'utf8'),
    ).resolves.toBe(source);
  });

  it('should add catalog entries for moved packages that use a pnpm catalog', async () => {
    // The detected package manager is cached per directory
    const pnpmDir = createMockDirectory();
    overrideTargetPaths(pnpmDir.path);
    pnpmDir.setContent({
      'package.json': JSON.stringify({ name: 'root' }),
      'pnpm-workspace.yaml': `packages:
  - packages/*

catalog:
  '@backstage/custom': ^1.0.1 # the old name

catalogs:
  next:
    '@backstage/custom': ^1.1.0-next.0
    '@backstage-community/custom': ^2.0.0
`,
      node_modules: {
        '@backstage': {
          custom: {
            'package.json': JSON.stringify({
              name: '@backstage/custom',
              version: '1.0.1',
              backstage: { moved: '@backstage-community/custom' },
            }),
          },
        },
      },
      packages: {
        a: {
          'package.json': JSON.stringify({
            name: 'a',
            dependencies: { '@backstage/custom': 'catalog:' },
          }),
        },
        b: {
          'package.json': JSON.stringify({
            name: 'b',
            dependencies: { '@backstage/custom': 'catalog:next' },
          }),
        },
        c: {
          'package.json': JSON.stringify({
            name: 'c',
            dependencies: { '@backstage/custom': 'catalog:missing' },
          }),
        },
      },
    });

    const { warn } = await withLogCollector(async () => {
      await expect(migrateMovedPackages()).resolves.toBe(true);
    });
    // A catalog without an entry to copy leaves the dependency as it is
    expect(warn).toEqual([
      'Skipping the moved package @backstage/custom in c (dependencies), since the missing catalog has no entry for it',
    ]);
    await expect(
      fs.readJson(pnpmDir.resolve('packages/c/package.json')),
    ).resolves.toEqual({
      name: 'c',
      dependencies: { '@backstage/custom': 'catalog:missing' },
    });

    // The catalog that already has an entry for the new name is left alone
    expect(await fs.readFile(pnpmDir.resolve('pnpm-workspace.yaml'), 'utf8'))
      .toBe(`packages:
  - packages/*

catalog:
  '@backstage/custom': ^1.0.1 # the old name
  '@backstage-community/custom': ^1.0.1

catalogs:
  next:
    '@backstage/custom': ^1.1.0-next.0
    '@backstage-community/custom': ^2.0.0
`);
    await expect(
      fs.readJson(pnpmDir.resolve('packages/a/package.json')),
    ).resolves.toEqual({
      name: 'a',
      dependencies: { '@backstage-community/custom': 'catalog:' },
    });
    await expect(
      fs.readJson(pnpmDir.resolve('packages/b/package.json')),
    ).resolves.toEqual({
      name: 'b',
      dependencies: { '@backstage-community/custom': 'catalog:next' },
    });
  });

  it('should only migrate the dependencies that a bump updates when asked', async () => {
    const pnpmDir = createMockDirectory();
    overrideTargetPaths(pnpmDir.path);
    const packageJson = (name: string, range: string) =>
      JSON.stringify({ name, dependencies: { '@backstage/custom': range } });
    pnpmDir.setContent({
      'package.json': JSON.stringify({ name: 'root' }),
      'pnpm-workspace.yaml': `packages:
  - packages/*

catalog:
  '@backstage/custom': ^1.0.1
  '@backstage-community/custom': ^1.0.1

catalogs:
  next:
    '@backstage/custom': ^1.1.0
`,
      node_modules: {
        '@backstage': {
          custom: {
            'package.json': JSON.stringify({
              name: '@backstage/custom',
              version: '1.0.1',
              backstage: { moved: '@backstage-community/custom' },
            }),
          },
        },
      },
      packages: {
        range: { 'package.json': packageJson('range', '^1.0.1') },
        default: { 'package.json': packageJson('default', 'catalog: ') },
        next: { 'package.json': packageJson('next', 'catalog: next') },
        conflict: {
          'package.json': JSON.stringify({
            name: 'conflict',
            dependencies: {
              '@backstage/custom': 'catalog:next',
              '@backstage-community/custom': 'catalog:',
            },
          }),
          src: { 'index.ts': "import '@backstage/custom';" },
        },
        // The source code of a package is migrated as a whole, so a package
        // with only one of its declarations bumped is left alone
        mixed: {
          'package.json': JSON.stringify({
            name: 'mixed',
            dependencies: { '@backstage/custom': 'catalog:next' },
            devDependencies: { '@backstage/custom': '^1.0.1' },
          }),
          src: { 'index.ts': "import '@backstage/custom';" },
        },
        'mixed-optional': {
          'package.json': JSON.stringify({
            name: 'mixed-optional',
            devDependencies: { '@backstage/custom': '^1.0.1' },
            optionalDependencies: {
              '@backstage/custom': 'catalog:next',
              // Not installed, as optional dependencies often aren't
              'not-installed': '^1.0.0',
            },
          }),
        },
      },
    });
    const readDependencies = async (name: string) =>
      Object.keys(
        (await fs.readJson(pnpmDir.resolve(`packages/${name}/package.json`)))
          .dependencies,
      );

    const names = new Set(['@backstage/custom']);
    // With --catalog, only the references to that catalog
    const { warn: nextWarnings } = await withLogCollector(async () => {
      await expect(
        migrateMovedPackages({ onlyBumped: { names, catalog: 'next' } }),
      ).resolves.toBe(true);
    });
    expect(nextWarnings).toContain(
      'Skipping the moved package @backstage/custom in conflict (dependencies), since @backstage-community/custom is already declared with a different range',
    );
    await expect(
      fs.readJson(pnpmDir.resolve('packages/conflict/package.json')),
    ).resolves.toEqual({
      name: 'conflict',
      dependencies: {
        '@backstage/custom': 'catalog:next',
        '@backstage-community/custom': 'catalog:',
      },
    });
    await expect(
      fs.readFile(pnpmDir.resolve('packages/conflict/src/index.ts'), 'utf8'),
    ).resolves.toBe("import '@backstage/custom';");
    await expect(readDependencies('next')).resolves.toEqual([
      '@backstage-community/custom',
    ]);
    await expect(readDependencies('range')).resolves.toEqual([
      '@backstage/custom',
    ]);
    await expect(readDependencies('default')).resolves.toEqual([
      '@backstage/custom',
    ]);

    // Without it, the version ranges and the default catalog
    const { warn } = await withLogCollector(async () => {
      await expect(
        migrateMovedPackages({ onlyBumped: { names } }),
      ).resolves.toBe(true);
    });
    await expect(readDependencies('range')).resolves.toEqual([
      '@backstage-community/custom',
    ]);
    await expect(readDependencies('default')).resolves.toEqual([
      '@backstage-community/custom',
    ]);

    expect(warn).toEqual([
      'Skipping the moved package @backstage/custom in mixed (devDependencies), since another declaration of it in mixed is left as it is',
      'Skipping the moved package @backstage/custom in mixed-optional (devDependencies), since another declaration of it in mixed-optional is left as it is',
    ]);
    await expect(
      fs.readJson(pnpmDir.resolve('packages/mixed-optional/package.json')),
    ).resolves.toEqual({
      name: 'mixed-optional',
      devDependencies: { '@backstage/custom': '^1.0.1' },
      optionalDependencies: {
        '@backstage/custom': 'catalog:next',
        'not-installed': '^1.0.0',
      },
    });
    await expect(
      fs.readJson(pnpmDir.resolve('packages/mixed/package.json')),
    ).resolves.toEqual({
      name: 'mixed',
      dependencies: { '@backstage/custom': 'catalog:next' },
      devDependencies: { '@backstage/custom': '^1.0.1' },
    });
    await expect(
      fs.readFile(pnpmDir.resolve('packages/mixed/src/index.ts'), 'utf8'),
    ).resolves.toBe("import '@backstage/custom';");
  });

  it('should replace the occurrences of the moved package in files inside the correct package', async () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      node_modules: {
        '@backstage': {
          custom: {
            'package.json': JSON.stringify({
              name: '@backstage-extra/custom',
              version: '1.0.1',
              backstage: {
                moved: '@backstage-community/custom',
              },
            }),
          },
          'custom-two': {
            'package.json': JSON.stringify({
              name: '@backstage-extra/custom-two',
              version: '1.0.0',
              backstage: {
                moved: '@backstage-community/custom-two',
              },
            }),
          },
        },
      },
      packages: {
        a: {
          'package.json': JSON.stringify({
            name: 'a',
            dependencies: {
              '@backstage/core': '^1.0.5',
              '@backstage/custom': '^1.0.1',
              '@backstage/custom-two': '^1.0.0',
            },
          }),
          src: {
            'index.ts': "import { myThing } from '@backstage/custom';",
            'index.test.ts': "import { myThing } from '@backstage/custom-two';",
          },
        },
        b: {
          'package.json': JSON.stringify({
            name: 'b',
            dependencies: {
              '@backstage/core': '^1.0.3',
              '@backstage/theme': '^1.0.0',
              '@backstage/custom': '^1.1.0',
              '@backstage/custom-two': '^1.0.0',
            },
          }),
        },
      },
    });

    await withLogCollector(async () => {
      await migrate({ args: [], info: { usage: 'test', name: 'test' } });
    });

    expect(runObj.run).toHaveBeenCalledTimes(1);
    expect(runObj.run).toHaveBeenCalledWith(
      ['yarn', 'install'],
      expect.any(Object),
    );

    const indexA = await fs.readFile(
      mockDir.resolve('packages/a/src/index.ts'),
      'utf-8',
    );

    expect(indexA).toEqual(
      "import { myThing } from '@backstage-community/custom';",
    );

    const indexTestA = await fs.readFile(
      mockDir.resolve('packages/a/src/index.test.ts'),
      'utf-8',
    );

    expect(indexTestA).toEqual(
      "import { myThing } from '@backstage-community/custom-two';",
    );
  });

  it('should replace occurrences of changed packages, and is careful', async () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      node_modules: {
        '@backstage': {
          custom: {
            'package.json': JSON.stringify({
              name: '@backstage-extra/custom',
              version: '1.0.1',
              backstage: {
                moved: '@backstage-community/custom',
              },
            }),
          },
          'custom-two': {
            'package.json': JSON.stringify({
              name: '@backstage-extra/custom-two',
              version: '1.0.0',
            }),
          },
        },
      },
      packages: {
        a: {
          'package.json': JSON.stringify({
            name: 'a',
            dependencies: {
              '@backstage/core': '^1.0.5',
              '@backstage/custom': '^1.0.1',
              '@backstage/custom-two': '^1.0.0',
            },
          }),
          src: {
            'index.ts': "import { myThing } from '@backstage/custom';",
            'index.test.ts': "import { myThing } from '@backstage/custom-two';",
          },
        },
        b: {
          'package.json': JSON.stringify({
            name: 'b',
            dependencies: {
              '@backstage/core': '^1.0.3',
              '@backstage/theme': '^1.0.0',
              '@backstage/custom': '^1.1.0',
              '@backstage/custom-two': '^1.0.0',
            },
          }),
        },
      },
    });

    await withLogCollector(async () => {
      await migrate({ args: [], info: { usage: 'test', name: 'test' } });
    });

    expect(runObj.run).toHaveBeenCalledTimes(1);
    expect(runObj.run).toHaveBeenCalledWith(
      ['yarn', 'install'],
      expect.any(Object),
    );

    const indexA = await fs.readFile(
      mockDir.resolve('packages/a/src/index.ts'),
      'utf-8',
    );

    expect(indexA).toEqual(
      "import { myThing } from '@backstage-community/custom';",
    );

    const indexTestA = await fs.readFile(
      mockDir.resolve('packages/a/src/index.test.ts'),
      'utf-8',
    );

    expect(indexTestA).toEqual(
      "import { myThing } from '@backstage/custom-two';",
    );
  });
});
