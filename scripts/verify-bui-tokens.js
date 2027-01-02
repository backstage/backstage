#!/usr/bin/env node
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

const { execFileSync } = require('node:child_process');
const { basename, resolve: resolvePath } = require('node:path');
const { loadESLint } = require('eslint');

/**
 * This script checks that every `--bui-*` token read in the repo is defined by
 * `@backstage/ui`.
 *
 * It runs the same lint rule as `yarn lint`, but on all packages. Linting only
 * covers changed packages, so it doesn't notice when a token that other packages
 * still read is removed.
 */

const rootDir = resolvePath(__dirname, '..');

async function main() {
  const files = execFileSync(
    'git',
    [
      'grep',
      '--untracked',
      '-l',
      '-e',
      '--bui-',
      '--',
      ...['js', 'jsx', 'ts', 'tsx', 'css'].map(ext => `*.${ext}`),
      // Contains tokens that don't exist on purpose
      ':!packages/eslint-plugin',
      // Describes old versions
      ':!docs-ui/src/utils/changelogs',
    ],
    { cwd: rootDir, encoding: 'utf8' },
  )
    .trim()
    .split('\n');

  const ESLint = await loadESLint({ useFlatConfig: true });
  const eslint = new ESLint({
    cwd: rootDir,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ['**/*.{js,jsx,ts,tsx}'],
        languageOptions: {
          parser: require('@typescript-eslint/parser'),
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        plugins: { '@backstage': require('@backstage/eslint-plugin') },
        rules: { '@backstage/no-unknown-bui-tokens': 'error' },
      },
    ],
  });

  // The rule reports nothing if it can't find the tokens of Backstage UI
  const [canary] = await eslint.lintText(`'var(--bui-${'does-not-exist'})';`, {
    filePath: 'canary.ts',
  });
  if (canary.errorCount !== 1) {
    throw new Error('Failed to find the tokens of @backstage/ui');
  }

  const results = await eslint.lintFiles(
    files.filter(file => !file.endsWith('.css')),
  );
  // The rule reads CSS files through their imports, so import each one to also
  // cover the ones that no source file imports. This is stricter than linting,
  // since it doesn't see the tokens that components set.
  for (const file of files.filter(name => name.endsWith('.css'))) {
    results.push(
      ...(await eslint.lintText(`import './${basename(file)}';`, {
        filePath: `${file}.ts`,
      })),
    );
  }

  // The other rules that `eslint-disable` comments mention don't exist here
  const problems = results.flatMap(({ filePath, messages }) =>
    messages
      .filter(
        ({ ruleId, fatal }) =>
          fatal || ruleId === '@backstage/no-unknown-bui-tokens',
      )
      // Restores the name of CSS files, whose line number is in the message
      .map(
        ({ line, message }) =>
          `${`${filePath}:${line}`.replace(/\.css\.ts:1$/, '.css')} ${message}`,
      ),
  );

  if (problems.length > 0) {
    console.error(problems.join('\n'));
    console.error(
      '\nIf a component sets the token, register it with @property in the CSS file that reads it.',
    );
    process.exit(1);
  }
}

main().catch(error => {
  console.error(error.stack);
  process.exit(1);
});
