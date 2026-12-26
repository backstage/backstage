/*
 * Copyright 2023 The Backstage Authors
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

import path from 'node:path';
import rule from '../rules/no-mixed-plugin-imports';
import { RuleTester } from './__testUtils__/ruleTester';

const RULE = 'no-mixed-plugin-imports';
const FIXTURE = path.resolve(__dirname, '__fixtures__/monorepo');

const ERR = (
  sourcePackage: string,
  sourceRole: string,
  targetPackage: string,
  targetRole: string,
) => ({
  message: `${sourcePackage} (${sourceRole}) uses forbidden import from ${targetPackage} (${targetRole}).`,
  suggestions: [
    {
      messageId: 'useReactPlugin',
      output: `import '${targetPackage}-react'`,
    },
    {
      messageId: 'useCommonPlugin',
      output: `import '${targetPackage}-common'`,
    },
  ],
});

// cwd must be restored
const origDir = process.cwd();
afterAll(() => {
  process.chdir(origDir);
});
process.chdir(FIXTURE);

const ruleTester = new RuleTester({
  languageOptions: {
    sourceType: 'module',
    ecmaVersion: 2021,
  },
});

ruleTester.run(RULE, rule, {
  valid: [
    {
      code: `import '@internal/inline'`,
      filename: path.join(FIXTURE, 'packages/bar/src/index.ts'),
    },
  ],
  invalid: [
    {
      code: `import '@internal/foo'`,
      filename: path.join(FIXTURE, 'packages/bar/src/index.ts'),
      errors: [
        ERR(
          '@internal/bar',
          'frontend-plugin',
          '@internal/foo',
          'frontend-plugin',
        ),
      ],
    },
    {
      // A negated pattern that names the package's location must not exclude
      // files in that package just because their relative path differs. The
      // pattern spells out the fixture path, so that it also matches when the
      // checkout itself is below a directory that starts with a dot.
      code: `import '@internal/foo'`,
      filename: path.join(FIXTURE, 'packages/bar/src/index.ts'),
      options: [
        {
          excludedFiles: [
            `!${FIXTURE.split(path.sep).join('/')}/packages/bar/**`,
          ],
        },
      ],
      errors: [
        ERR(
          '@internal/bar',
          'frontend-plugin',
          '@internal/foo',
          'frontend-plugin',
        ),
      ],
    },
  ],
});
