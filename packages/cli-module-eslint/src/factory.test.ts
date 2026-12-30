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
import { execFileSync } from 'node:child_process';

// ESLint runs in a separate process so that it loads the config the same way
// as outside of Jest, which the plugin resolution of the base config relies on.
const lintScript = `
const { join, relative, sep } = require('node:path');
const input = JSON.parse(process.argv[1]);
const eslintDirs = ['eslint', '@eslint/eslintrc'].map(
  name => sep + join('node_modules', name) + sep,
);

async function lint() {
  const { ESLint } = require(input.eslintPath);
  const results = await new ESLint({ cwd: input.dir }).lintFiles(['.']);
  return results.flatMap(result => {
    const file = relative(input.dir, result.filePath).split(sep).join('/');
    return result.messages.map(m => file + ': ' + (m.ruleId ?? m.message));
  });
}

(async () => {
  const messages = [];
  for (let i = 0; i < input.instances; i++) {
    if (i > 0) {
      // Loads another instance of ESLint, with its own config loader, like
      // another installation of ESLint in the same process
      for (const id of Object.keys(require.cache)) {
        if (eslintDirs.some(dir => id.includes(dir))) {
          delete require.cache[id];
        }
      }
    }
    messages.push(...(await lint()));
  }
  process.stdout.write(JSON.stringify(messages));
})().catch(error => {
  console.error(error);
  process.exit(1);
});
`;

describe('factory', () => {
  // The mock directory is outside of this repository, so the package being
  // linted can't load anything from its own location, like in a repository
  // where the dependencies of the CLI aren't hoisted.
  const mockDir = createMockDirectory();
  const factoryPath = require.resolve('../config/factory');

  // Lints the package with the given number of ESLint instances in turn, in one
  // process, and returns the messages of all of them
  function lint(instances = 1): string[] {
    const output = execFileSync(
      process.execPath,
      [
        '-e',
        lintScript,
        JSON.stringify({
          dir: mockDir.path,
          eslintPath: require.resolve('eslint'),
          instances,
        }),
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return JSON.parse(output);
  }

  it('loads the configs, parser and plugins from the CLI', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-plugin',
        backstage: { role: 'frontend-plugin' },
      }),
      '.eslintrc.js': `module.exports = require(${JSON.stringify(
        factoryPath,
      )})(__dirname, { root: true, settings: { react: { version: '18.0' } } });`,
      'config.d.ts': [
        "import { Unused } from './unused';",
        '',
        'export interface Config {}',
        '',
      ].join('\n'),
      'src/index.tsx': [
        "import { useState } from 'react';",
        'export const size = 1;',
        '',
        'export function Image(props: { show: boolean }) {',
        '  if (props.show) {',
        '    const [size] = useState(2);',
        '    return <img src={String(size)} />;',
        '  }',
        '  return null;',
        '}',
        '',
      ].join('\n'),
      'src/index.test.ts': [
        "import { size } from './index';",
        '',
        "it.only('has a size', () => {",
        '  expect(size).toBe(1);',
        '});',
        '',
      ].join('\n'),
    });

    // ESLint fails if any plugin can't be loaded, and these rules show that the
    // plugins of the base config and the shared configs it extends are active
    const messages = lint();
    expect(messages).toEqual(
      expect.arrayContaining([
        'config.d.ts: unused-imports/no-unused-imports',
        'src/index.tsx: import/newline-after-import',
        'src/index.tsx: @typescript-eslint/no-shadow',
        'src/index.tsx: react-hooks/rules-of-hooks',
        'src/index.tsx: jsx-a11y/alt-text',
        'src/index.test.ts: jest/no-focused-tests',
      ]),
    );

    // Each ESLint instance in a process loads the plugins the same way
    expect(lint(2)).toEqual([...messages, ...messages]);
  });

  it('uses the copy of a plugin that the package declares itself', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-library',
        backstage: { role: 'node-library' },
      }),
      '.eslintrc.js': `module.exports = require(${JSON.stringify(
        factoryPath,
      )})(__dirname, { root: true, plugins: ['jest'] });`,
      // A copy of the plugin at another path than the one the CLI uses. ESLint
      // fails with a conflict if the configs load the plugin from both paths.
      'node_modules/eslint-plugin-jest/package.json': JSON.stringify({
        name: 'eslint-plugin-jest',
        main: 'index.js',
      }),
      'node_modules/eslint-plugin-jest/index.js': `module.exports = require(${JSON.stringify(
        require.resolve('eslint-plugin-jest'),
      )});`,
      'src/index.test.ts': [
        "it.only('runs', () => {",
        '  expect(1).toBe(1);',
        '});',
        '',
      ].join('\n'),
    });

    expect(lint()).toEqual(['src/index.test.ts: jest/no-focused-tests']);
  });

  it('reports lodash imports that break the ESM build of common libraries', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-common',
        backstage: { role: 'common-library' },
      }),
      '.eslintrc.js': `module.exports = require(${JSON.stringify(
        factoryPath,
      )})(__dirname, { root: true, rules: { 'import/no-extraneous-dependencies': 'off' } });`,
      'src/named.ts': "export { trimEnd } from 'lodash';\n",
      'src/subpath.ts': [
        "import isEqual from 'lodash/isEqual';",
        '',
        "export { default as uniqBy } from 'lodash/uniqBy';",
        'export const same = isEqual(1, 1);',
        '',
      ].join('\n'),
      'src/dynamic.ts': "export const load = () => import('lodash/isEqual');\n",
      'src/allowed.ts': [
        "import lodash from 'lodash';",
        "import isEqual from 'lodash/isEqual.js';",
        "import type { DebouncedFunc } from 'lodash';",
        "import type debounce from 'lodash/debounce';",
        '',
        'export type Debounce = typeof debounce | DebouncedFunc<() => void>;',
        'export const same = isEqual(1, 1) && lodash.isEqual(1, 1);',
        "export const load = () => import('lodash/isEqual.js');",
        '',
      ].join('\n'),
    });

    expect(lint()).toEqual([
      'src/dynamic.ts: no-restricted-syntax',
      'src/named.ts: no-restricted-syntax',
      'src/subpath.ts: no-restricted-syntax',
      'src/subpath.ts: no-restricted-syntax',
    ]);
  });
});
