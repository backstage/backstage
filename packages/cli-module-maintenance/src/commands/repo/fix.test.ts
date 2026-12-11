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

import { fixEslintrcFactoryPath, type FixablePackage } from './fix';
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
      "module.exports = require('@backstage/cli-module-eslint/config/eslint-factory')(__dirname);\n",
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
      "module.exports = require('@backstage/cli-module-eslint/config/eslint-factory')(__dirname);\n",
    );
    expect(
      await fs.readFile(resolvePath(spread.dir, '.eslintrc.js'), 'utf8'),
    ).toBe(
      "const factory = require('@backstage/cli-module-eslint/config/eslint-factory');\nmodule.exports = factory(__dirname, { rules: {} });\n",
    );
    expect(
      await fs.readFile(resolvePath(current.dir, '.eslintrc.js'), 'utf8'),
    ).toBe(
      "module.exports = require('@backstage/cli-module-eslint/config/eslint-factory')(__dirname);\n",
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
