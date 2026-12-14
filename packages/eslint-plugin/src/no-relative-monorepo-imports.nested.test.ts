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

import { RuleTester } from 'eslint';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import rule from '../rules/no-relative-monorepo-imports';

// Relative imports between a package and a package nested inside its
// directory are forbidden in both directions. This lives in its own file
// because the package list is cached per module.

const RULE = 'no-relative-monorepo-imports';
const FIXTURE = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), 'no-relative-monorepo-imports-')),
);
const OUTER = path.join(FIXTURE, 'packages/outer');
const INNER = path.join(OUTER, 'plugins/inner');

function writeJson(filePath: string, data: object) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data));
}

writeJson(path.join(FIXTURE, 'package.json'), {
  name: 'root',
  private: true,
  workspaces: ['packages/*', 'packages/outer/plugins/*'],
});
writeJson(path.join(OUTER, 'package.json'), { name: '@internal/outer' });
writeJson(path.join(INNER, 'package.json'), { name: '@internal/inner' });

const ERR_FORBIDDEN = (newImp: string) => ({
  message: `Relative imports of monorepo packages are forbidden, use '${newImp}' instead`,
});

// cwd must be restored
const origDir = process.cwd();
afterAll(() => {
  process.chdir(origDir);
  fs.rmSync(FIXTURE, { recursive: true, force: true });
});
process.chdir(FIXTURE);

const ruleTester = new RuleTester({
  parserOptions: {
    sourceType: 'module',
    ecmaVersion: 2021,
  },
});

ruleTester.run(RULE, rule, {
  valid: [
    {
      code: `import { x } from './x'`,
      filename: path.join(OUTER, 'src/index.ts'),
    },
    {
      code: `import { x } from '../x'`,
      filename: path.join(INNER, 'src/sub/index.ts'),
    },
    // A directory of the outer package that holds no package of its own
    {
      code: `import { x } from '../plugins/x'`,
      filename: path.join(OUTER, 'src/index.ts'),
    },
  ],
  invalid: [
    {
      code: `import { x } from '../plugins/inner/src/x'`,
      filename: path.join(OUTER, 'src/index.ts'),
      errors: [ERR_FORBIDDEN('@internal/inner/src/x')],
    },
    {
      code: `import { x } from '../../../src/x'`,
      filename: path.join(INNER, 'src/index.ts'),
      errors: [ERR_FORBIDDEN('@internal/outer/src/x')],
    },
  ],
});
