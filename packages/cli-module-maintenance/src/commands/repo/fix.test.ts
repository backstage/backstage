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

import {
  fixCliModuleNativeTypeScript,
  fixEslintrcFactoryPath,
  type FixablePackage,
} from './fix.ts';
import fs from 'fs-extra';
import os from 'node:os';
import { resolve as resolvePath } from 'node:path';

async function createPackage(content?: string): Promise<FixablePackage> {
  const dir = await fs.mkdtemp(resolvePath(os.tmpdir(), 'fix-test-'));
  if (content !== undefined) {
    await fs.writeFile(resolvePath(dir, '.eslintrc.js'), content);
  }
  return {
    dir,
    changed: false,
    packageJson: { name: `test-package-${Math.random()}` },
  } as unknown as FixablePackage;
}

describe('fixEslintrcFactoryPath', () => {
  it('rewrites the deprecated factory path, and only marks those packages as changed', async () => {
    const legacy = await createPackage(
      "module.exports = require('@backstage/cli/config/eslint-factory')(__dirname);\n",
    );
    const spread = await createPackage(
      "const factory = require('@backstage/cli/config/eslint-factory');\nmodule.exports = factory(__dirname, { rules: {} });\n",
    );
    const current = await createPackage(
      "module.exports = require('@backstage/cli-module-eslint/config/factory')(__dirname);\n",
    );
    const noConfig = await createPackage();

    await fixEslintrcFactoryPath([legacy, spread, current, noConfig], {
      check: false,
    });

    expect(legacy.changed).toBe(true);
    expect(spread.changed).toBe(true);
    expect(current.changed).toBe(false);
    expect(noConfig.changed).toBe(false);

    expect(
      await fs.readFile(resolvePath(legacy.dir, '.eslintrc.js'), 'utf8'),
    ).toBe(
      "module.exports = require('@backstage/cli-module-eslint/config/factory')(__dirname);\n",
    );
    expect(
      await fs.readFile(resolvePath(spread.dir, '.eslintrc.js'), 'utf8'),
    ).toBe(
      "const factory = require('@backstage/cli-module-eslint/config/factory');\nmodule.exports = factory(__dirname, { rules: {} });\n",
    );
    expect(
      await fs.readFile(resolvePath(current.dir, '.eslintrc.js'), 'utf8'),
    ).toBe(
      "module.exports = require('@backstage/cli-module-eslint/config/factory')(__dirname);\n",
    );
  });

  it('detects without rewriting in check mode', async () => {
    const legacy = await createPackage(
      "module.exports = require('@backstage/cli/config/eslint-factory')(__dirname);\n",
    );

    await fixEslintrcFactoryPath([legacy], { check: true });

    expect(legacy.changed).toBe(true);
    expect(
      await fs.readFile(resolvePath(legacy.dir, '.eslintrc.js'), 'utf8'),
    ).toBe(
      "module.exports = require('@backstage/cli/config/eslint-factory')(__dirname);\n",
    );
  });
});

describe('fixCliModuleNativeTypeScript', () => {
  async function createCliModulePackage(
    files: Record<string, string>,
    role = 'cli-module',
  ): Promise<FixablePackage> {
    const dir = await fs.mkdtemp(resolvePath(os.tmpdir(), 'fix-cli-module-'));
    for (const [name, content] of Object.entries(files)) {
      await fs.outputFile(resolvePath(dir, name), content);
    }
    return {
      dir,
      changed: false,
      packageJson: {
        name: '@internal/cli-module-test',
        main: 'src/index.ts',
        backstage: { role },
      },
    } as unknown as FixablePackage;
  }

  const legacyIndex = [
    "import { createCliModule } from '@backstage/cli-node';",
    "import packageJson from '../package.json';",
    '',
    'export default createCliModule({',
    '  packageJson,',
    '  init: async reg => {',
    "    reg.addCommand({ execute: { loader: () => import('./commands/example') } });",
    "    reg.addCommand({ execute: { loader: () => import('./apis') } });",
    '  },',
    '});',
    '',
  ].join('\n');

  it('adds file extensions and loads package.json natively, only for cli modules', async () => {
    const pkg = await createCliModulePackage({
      'src/index.ts': legacyIndex,
      'src/commands/example.ts':
        "import { x } from '../lib/x';\nexport default x;\n",
      'src/lib/x.ts': 'export const x = 1;\n',
      'src/apis/index.ts': 'export {};\n',
    });
    const other = await createCliModulePackage(
      { 'src/index.ts': legacyIndex, 'src/commands/example.ts': '' },
      'node-library',
    );

    await fixCliModuleNativeTypeScript([pkg, other], { check: false });

    expect(pkg.changed).toBe(true);
    expect(other.changed).toBe(false);
    const index = await fs.readFile(
      resolvePath(pkg.dir, 'src/index.ts'),
      'utf8',
    );
    expect(index).toContain("import { createRequire } from 'node:module';");
    expect(index).toContain(
      "packageJson: createRequire(import.meta.url)('../package.json') as {",
    );
    expect(index).not.toContain("from '../package.json'");
    expect(index).toContain("import('./commands/example.ts')");
    expect(index).toContain("import('./apis/index.ts')");
    expect(
      await fs.readFile(
        resolvePath(pkg.dir, 'src/commands/example.ts'),
        'utf8',
      ),
    ).toContain("from '../lib/x.ts'");
    expect(
      await fs.readFile(resolvePath(other.dir, 'src/index.ts'), 'utf8'),
    ).toBe(legacyIndex);

    const second = { ...pkg, changed: false };
    await fixCliModuleNativeTypeScript([second], { check: false });
    expect(second.changed).toBe(false);
  });

  it('detects without rewriting in check mode', async () => {
    const pkg = await createCliModulePackage({
      'src/index.ts': legacyIndex,
      'src/commands/example.ts': '',
      'src/apis/index.ts': '',
    });

    await fixCliModuleNativeTypeScript([pkg], { check: true });

    expect(pkg.changed).toBe(true);
    expect(
      await fs.readFile(resolvePath(pkg.dir, 'src/index.ts'), 'utf8'),
    ).toBe(legacyIndex);
  });
});
