/*
 * Copyright 2027 The Backstage Authors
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
import rule from '../rules/no-unknown-bui-tokens';
import { RuleTester } from './__testUtils__/ruleTester';

// Jest resolves all CSS files to a stub, so find the styles of the fixture here
jest.mock('node:module', () => ({
  ...jest.requireActual('node:module'),
  createRequire: (from: string) => ({
    resolve(request: string) {
      const match = from.match(/^.*__fixtures__.bui-tokens/);
      if (match && request === '@backstage/ui/css/styles.css') {
        return `${match[0]}/ui/styles.css`;
      }
      throw new Error(`Cannot find module '${request}'`);
    },
  }),
}));

const ruleTester = new RuleTester({
  languageOptions: {
    sourceType: 'module',
    ecmaVersion: 2021,
  },
});

const filename = path.resolve(__dirname, '__fixtures__/bui-tokens/src/a.ts');

const unknown = (token: string, location = '', hint = '') =>
  `'${token}'${location} is not defined by the installed version of @backstage/ui.${hint}`;

const surfaceHint = " Use '--bui-bg-app' instead.";

const stylesheetErrors = [
  {
    message: unknown(
      '--bui-bg-surface-0',
      ' in invalid.module.css:7',
      surfaceHint,
    ),
  },
  { message: unknown('--bui-missing', ' in invalid.module.css:8') },
  { message: unknown('--bui-removed', ' in nested/imported.css:4') },
];

ruleTester.run('no-unknown-bui-tokens', rule, {
  valid: [
    { filename, code: `const s = 'var(--bui-fg-primary)'` },
    { filename, code: `const s = 'var(--bui-bg-solid) var(--other)'` },
    // The names of dynamic tokens are only checked up to the dynamic part
    { filename, code: 'const s = `var(--bui-gray-${level})`' },
    { filename, code: `const s = 'var(--bui-gray-' + level + ')'` },
    { filename, code: 'const s = `var(--bui-${name}-${level})`' },
    { filename, code: 'const s = `var(${name})`' },
    // Only reads are reported
    { filename, code: `const s = { '--bui-missing': '1px' }` },
    {
      filename,
      code: `const s = { '--bui-own': '1px', width: 'var(--bui-own)' }`,
    },
    {
      filename,
      code: `
        import './valid.module.css';
        element.style.setProperty('--bui-set-by-component', '1px');
      `,
    },
    {
      filename,
      code: 'const s = `a { --bui-own: 1px; width: var(--bui-own) }`',
    },
    {
      filename,
      code: 'const s = { [`--bui-own${i}`]: 1, width: "var(--bui-own1)" }',
    },
    { filename, code: `style.getPropertyValue('--bui-bg-app')` },
    { filename, code: 'style.getPropertyValue(`--bui-gray-${level}`)' },
    { filename, code: `style.removeProperty('--bui-missing')` },
    { filename, code: `import './theme.css'` },
    { filename, code: `import './does-not-exist.css'` },
    { filename, code: `import 'some-package/invalid.module.css'` },
    { filename, code: `import './invalid.module'` },
    // Without @backstage/ui there is nothing to compare with
    { filename: '/not-a-package/a.ts', code: `const s = 'var(--bui-missing)'` },
  ],

  invalid: [
    {
      filename,
      code: `const s = { color: 'var(--bui-missing, red)' }`,
      errors: [{ message: unknown('--bui-missing') }],
    },
    {
      filename,
      code: 'const s = `1px solid var( --bui-removed) ${x}`',
      errors: [{ message: unknown('--bui-removed') }],
    },
    {
      filename,
      code: `const s = 'var(--bui-bg-surface-0)'`,
      errors: [{ message: unknown('--bui-bg-surface-0', '', surfaceHint) }],
    },
    {
      filename,
      code: 'const s = { [`--bui-${name}`]: 1, width: "var(--bui-missing)" }',
      errors: [{ message: unknown('--bui-missing') }],
    },
    {
      filename,
      code: `if (name === '--bui-miss') s = 'var(--bui-missing)'`,
      errors: [{ message: unknown('--bui-missing') }],
    },
    {
      filename,
      code: 'const s = `var(--bui-shadow-${level})`',
      errors: [{ message: unknown('--bui-shadow-*') }],
    },
    {
      filename,
      code: `
        style.getPropertyValue('--bui-missing');
        style.removeProperty('--bui-missing');
        style.removeProperty(\`--bui-missing\`);
        style.getPropertyValue(\`--bui-missing-\${level}\`);
        throw new Error('Use --bui-missing');
        const s = 'var(--bui-missing)';
        style.getPropertyValue('--bui-missing-' + level);
        style.removeProperty('--bui-missing-' + level);
        const t = 'var(--bui-missing-1)';
      `,
      errors: [
        { message: unknown('--bui-missing'), line: 2 },
        { message: unknown('--bui-missing-*'), line: 5 },
        { message: unknown('--bui-missing'), line: 7 },
        { message: unknown('--bui-missing-*'), line: 8 },
        { message: unknown('--bui-missing-1'), line: 10 },
      ],
    },
    {
      filename,
      code: `import './valid.module.css'`,
      errors: [
        {
          message: unknown('--bui-set-by-component', ' in valid.module.css:11'),
        },
      ],
    },
    ...[
      `import styles from './invalid.module.css'`,
      `import './invalid.module.css?inline'`,
      `export { default } from './invalid.module.css'`,
      `import('./invalid.module.css')`,
      `require('./invalid.module.css')`,
    ].map(code => ({ filename, code, errors: stylesheetErrors })),
    {
      filename,
      code: `import './composes.module.css'`,
      errors: [stylesheetErrors[2], stylesheetErrors[0], stylesheetErrors[1]],
    },
  ],
});
