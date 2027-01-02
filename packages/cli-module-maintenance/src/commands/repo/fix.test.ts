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

import { spawnSync } from 'node:child_process';
import fs from 'fs-extra';
import os from 'node:os';
import { resolve as resolvePath } from 'node:path';

describe('repo fix', () => {
  const bin = resolvePath(
    __dirname,
    '../../../bin/backstage-cli-module-maintenance',
  );
  let cwd: string;

  beforeEach(async () => {
    cwd = await fs.mkdtemp(resolvePath(os.tmpdir(), 'fix-test-'));
  });

  afterEach(async () => {
    await fs.remove(cwd);
  });

  function run(...args: string[]) {
    return spawnSync(process.execPath, [bin, 'repo', 'fix', ...args], {
      cwd,
      encoding: 'utf8',
    });
  }

  it('checks a standalone package without writing and opts into publishing fixes', async () => {
    const file = resolvePath(cwd, 'package.json');
    const config = resolvePath(cwd, '.eslintrc.js');
    const legacy =
      "const factory = require('@backstage/cli/config/eslint-factory');\nmodule.exports = factory(__dirname, { rules: {} });\n";
    const pkg = {
      name: '@test/plugin-catalog-backend-module-example',
      version: '1.0.0',
      backstage: { role: 'backend-plugin-module' },
      exports: './src/index.ts',
    };
    await fs.writeJson(file, pkg);
    await fs.writeFile(config, legacy);

    const check = run('--check');
    expect(check.stderr).toContain('repo fix is deprecated');
    expect(check.stderr).toContain('"mrl check"');
    expect(check.stderr).not.toContain('--fix');
    expect(check.stderr).toContain(
      'https://backstage.io/docs/tooling/package-metadata/#migrating-from-repo-fix',
    );
    expect(check.status).toBe(1);
    expect(await fs.readJson(file)).toEqual(pkg);
    expect(await fs.readFile(config, 'utf8')).toBe(legacy);

    const fix = run();
    expect(fix.stderr).toContain('"mrl check --fix"');
    expect(fix.status).toBe(0);
    expect(await fs.readFile(config, 'utf8')).toBe(
      legacy.replace(
        '@backstage/cli/config/eslint-factory',
        '@backstage/cli-module-eslint/config/factory',
      ),
    );
    expect((await fs.readJson(file)).backstage).toEqual(pkg.backstage);
    expect(run('--check').status).toBe(0);
    expect(run('--publish').status).toBe(0);
    expect((await fs.readJson(file)).backstage).toEqual({
      ...pkg.backstage,
      pluginId: 'catalog',
      pluginPackage: '@backstage/plugin-catalog-backend',
    });
  });
});
