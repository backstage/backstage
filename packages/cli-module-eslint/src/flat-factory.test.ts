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

type RuleEntry = [number, ...any[]];

type FileConfig = {
  settings: Record<string, any>;
  globals: string[];
  sourceType: string;
  parserOptions: Record<string, any>;
  rules: Record<string, RuleEntry>;
};

// Some of the ESLint plugins in the config can't be loaded through the Jest
// module transforms, so the config is created and used in a separate process.
const inspectScript = `
const { relative, resolve, sep } = require('node:path');
const input = JSON.parse(process.argv[1]);
(async () => {
  const factory = require(input.factoryPath);
  let config;
  if (input.role) {
    config = factory.createConfigForRole(input.dir, input.role, input.options);
  } else if (input.useCreateConfig) {
    config = factory.createConfig(input.dir, input.options);
  } else {
    config = factory(input.dir, input.options);
  }
  const { loadESLint } = require(input.eslintPath);
  const ESLint = await loadESLint({ useFlatConfig: true });
  const eslint = new ESLint({
    cwd: input.dir,
    overrideConfigFile: true,
    overrideConfig: [...config, ...(input.extraConfigs ?? [])],
    errorOnUnmatchedPattern: false,
  });
  const output = { configs: {} };
  for (const file of input.files) {
    const c = await eslint.calculateConfigForFile(resolve(input.dir, file));
    output.configs[file] = c && {
      settings: c.settings,
      globals: Object.keys(c.languageOptions.globals).filter(
        name => c.languageOptions.globals[name] !== 'off',
      ),
      sourceType: c.languageOptions.sourceType,
      parserOptions: c.languageOptions.parserOptions,
      rules: c.rules,
    };
  }
  const results = await eslint.lintFiles(['.']);
  output.lintedFiles = results
    .map(r => relative(input.dir, r.filePath).split(sep).join('/'))
    .sort();
  if (input.text) {
    const [result] = await eslint.lintText(input.text.code, {
      filePath: resolve(input.dir, input.text.filePath),
    });
    output.textMessages = result.messages.map(m => m.ruleId ?? m.message);
  }
  process.stdout.write(JSON.stringify(output));
})().catch(error => {
  console.error(error);
  process.exit(1);
});
`;

describe('flat-factory', () => {
  const mockDir = createMockDirectory();

  function inspect(input: {
    role?: string;
    options?: object;
    extraConfigs?: object[];
    files: string[];
    useCreateConfig?: boolean;
    text?: { code: string; filePath: string };
  }) {
    const output = execFileSync(
      process.execPath,
      [
        '-e',
        inspectScript,
        JSON.stringify({
          ...input,
          dir: mockDir.path,
          factoryPath: require.resolve('../config/flat-factory'),
          eslintPath: require.resolve('eslint'),
        }),
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return JSON.parse(output) as {
      configs: Record<string, FileConfig>;
      lintedFiles: string[];
      textMessages?: string[];
    };
  }

  function restrictedImportNames(rule: RuleEntry) {
    return rule[1].paths.map((p: string | { name: string }) =>
      typeof p === 'string' ? p : p.name,
    );
  }

  function restrictedSyntaxMessages(rule: RuleEntry) {
    return rule.slice(1).map((s: { message: string }) => s.message);
  }

  it('creates a config based on the package role', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-plugin',
        backstage: { role: 'frontend-plugin' },
      }),
      'node_modules/react/package.json': JSON.stringify({
        name: 'react',
        version: '17.0.2',
      }),
    });

    const frontend = inspect({
      files: ['src/Component.tsx'],
      text: {
        code: [
          '// eslint-disable-next-line no-alert',
          "import { a } from './a';",
          "import { b } from './b';",
          "import('./c').then(a);",
          'b();',
        ].join('\n'),
        filePath: 'src/index.ts',
      },
    });
    const tsxConfig = frontend.configs['src/Component.tsx'];
    // The installed React version is used instead of 'detect'
    expect(tsxConfig.settings.react).toEqual({ version: '17.0.2' });
    expect(tsxConfig.parserOptions.ecmaFeatures).toEqual({
      jsx: true,
      globalReturn: false,
    });
    expect(tsxConfig.rules).toMatchObject({
      'react/react-in-jsx-scope': [0],
      'react/prop-types': [0],
      'react-hooks/rules-of-hooks': [2],
      '@backstage/no-undeclared-imports': [2],
    });
    expect(
      restrictedImportNames(tsxConfig.rules['no-restricted-imports']),
    ).toEqual(expect.arrayContaining(['@mui/material', 'fs']));
    // Unused disable directives are not reported by default
    // Only for the missing line after the static imports
    expect(frontend.textMessages).toEqual(['padding-line-between-statements']);

    // The latest version is assumed if React isn't installed, like 'detect'
    mockDir.clear();
    const webLibrary = inspect({
      role: 'web-library',
      files: ['src/index.ts'],
    });
    expect(webLibrary.configs['src/index.ts'].settings.react).toEqual({
      version: '999.999.999',
    });

    // The React rules are only included for frontend roles
    const withoutRole = inspect({
      useCreateConfig: true,
      files: ['src/index.ts'],
    });
    expect(withoutRole.configs['src/index.ts'].rules).not.toHaveProperty(
      'react-hooks/rules-of-hooks',
    );

    const commonLibrary = inspect({
      role: 'common-library',
      files: ['src/index.ts'],
    });
    const commonConfig = commonLibrary.configs['src/index.ts'];
    expect(commonConfig.settings?.react).toBeUndefined();
    expect(
      restrictedSyntaxMessages(commonConfig.rules['no-restricted-syntax']),
    ).toEqual([
      expect.stringContaining("Named imports from 'lodash'"),
      expect.stringContaining("Named re-exports from 'lodash'"),
      expect.stringContaining("Imports from 'lodash/*'"),
    ]);
  }, 60_000);

  it('applies options and only lints source files', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-backend',
        backstage: { role: 'backend-plugin' },
      }),
      'src/index.ts': 'export {};\n',
      'src/index.test.ts': 'export {};\n',
      'src/static/data.ts': 'export {};\n',
      'src/templates/template.ts': 'export {};\n',
      'src/__mocks__/data.json': '{}\n',
      'src/logo.png': 'not a script\n',
      'src/types.d.mts': 'export {};\n',
      'dev/index.js': 'export {};\n',
      'templates/template.ts': 'export {};\n',
      'dist/index.cjs': 'export {};\n',
      'dist-types/index.d.ts': 'export {};\n',
      '.storybook/main.js': 'export {};\n',
      'eslint.config.js': 'module.exports = [];\n',
      'README.md': '# test\n',
      bin: '#!/usr/bin/env node\n',
    });

    const result = inspect({
      options: {
        ignorePatterns: ['templates/**', 'static/'],
        parserOptions: { lib: ['ES2022'] },
        rules: { 'no-empty': 'off', 'import/newline-after-import': 'off' },
        tsRules: { 'no-debugger': 'warn' },
        testRules: {
          'no-alert': 'off',
          'import/newline-after-import': 'warn',
        },
        restrictedImports: [{ name: 'lodash', message: 'all' }],
        restrictedSrcImports: [{ name: 'chalk', message: 'src' }],
        restrictedTestImports: [{ name: 'supertest', message: 'tests' }],
        restrictedSyntax: [{ selector: 'WithStatement', message: 'all' }],
        restrictedSrcSyntax: [{ selector: 'ThisExpression', message: 'src' }],
        restrictedTestSyntax: [{ selector: 'Super', message: 'tests' }],
      },
      files: ['src/index.ts', 'src/index.test.ts', 'dev/index.js'],
    });

    // Only script files are linted, and dotfiles, the config file, build
    // output and the ignore patterns from the options are ignored
    expect(result.lintedFiles).toEqual([
      'dev/index.js',
      'src/index.test.ts',
      'src/index.ts',
      'src/templates/template.ts',
    ]);

    const srcConfig = result.configs['src/index.ts'];
    expect(srcConfig.parserOptions.lib).toEqual(['ES2022']);
    expect(srcConfig.globals).toEqual(
      expect.arrayContaining([
        'window',
        'process',
        'describe',
        '__non_webpack_require__',
      ]),
    );
    expect(srcConfig.rules).toMatchObject({
      'no-console': [0],
      'no-empty': [0],
      'padding-line-between-statements': [0, {}, {}, {}, {}],
      'no-debugger': [1],
      'no-alert': [2],
    });
    expect(
      restrictedImportNames(srcConfig.rules['no-restricted-imports']),
    ).toEqual(['lodash', 'chalk']);
    expect(
      restrictedSyntaxMessages(srcConfig.rules['no-restricted-syntax']),
    ).toEqual([
      expect.stringContaining('winston'),
      'all',
      expect.stringContaining('__dirname'),
      'src',
    ]);

    // Tests and files outside of src get the test rules
    for (const file of ['src/index.test.ts', 'dev/index.js']) {
      const testConfig = result.configs[file];
      expect(testConfig.rules['no-alert']).toEqual([0]);
      expect(testConfig.rules['padding-line-between-statements'][0]).toBe(1);
      expect(
        restrictedImportNames(testConfig.rules['no-restricted-imports']),
      ).toEqual(['lodash', 'supertest']);
      expect(
        restrictedSyntaxMessages(testConfig.rules['no-restricted-syntax']),
      ).toEqual([expect.stringContaining('winston'), 'all', 'tests']);
    }
    expect(result.configs['dev/index.js'].rules['no-debugger']).toEqual([2]);
  }, 60_000);

  it('can be extended with flat config objects and rejects other options', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'test-backend',
        backstage: { role: 'backend-plugin' },
      }),
    });

    const { configs } = inspect({
      options: { rules: { 'no-alert': 'warn' } },
      extraConfigs: [
        { files: ['src/generated/**'], rules: { 'no-alert': 'off' } },
      ],
      files: ['src/index.ts', 'src/generated/index.ts'],
    });
    expect(configs['src/index.ts'].rules['no-alert']).toEqual([1]);
    expect(configs['src/generated/index.ts'].rules['no-alert']).toEqual([0]);

    expect(() =>
      inspect({ options: { env: {}, overrides: [], rules: {} }, files: [] }),
    ).toThrow(
      "The flat config factory doesn't support these options: env, overrides.",
    );
  }, 60_000);

  it('enables the same rules as the .eslintrc factory', () => {
    mockDir.setContent({
      'package.json': JSON.stringify({ name: 'test-package' }),
      'compare.js': `
        const { join } = require('node:path');
        const [flatPath, eslintrcPath, eslintPath] = process.argv.slice(2);
        const flatFactory = require(flatPath);
        const eslintrcFactory = require(eslintrcPath);
        const { ESLint, loadESLint } = require(eslintPath);
        const severities = { off: 0, warn: 1, error: 2 };
        const getEnabledRules = ({ rules }) =>
          Object.fromEntries(
            Object.entries(rules)
              .map(([name, value]) => {
                const [severity, ...options] = [value].flat();
                return [name, [severities[severity] ?? severity, ...options]];
              })
              .filter(([, [severity]]) => severity !== 0)
              .sort(([a], [b]) => a.localeCompare(b)),
          );
        (async () => {
          const FlatESLint = await loadESLint({ useFlatConfig: true });
          const output = [];
          for (const role of ['frontend-plugin', 'backend-plugin', 'cli']) {
            const flat = new FlatESLint({
              cwd: __dirname,
              overrideConfigFile: true,
              overrideConfig: flatFactory.createConfigForRole(__dirname, role),
            });
            const eslintrc = new ESLint({
              cwd: __dirname,
              useEslintrc: false,
              overrideConfig: eslintrcFactory.createConfigForRole(__dirname, role),
            });
            for (const file of [
              'src/index.ts',
              'src/index.jsx',
              'src/index.test.tsx',
              'src/__mocks__/data.js',
              'src/setupTests.ts',
              'src/generated/index.ts',
              'dev/index.tsx',
              'config.d.ts',
            ]) {
              const path = join(__dirname, file);
              output.push({
                name: role + ' ' + file,
                flat: getEnabledRules(await flat.calculateConfigForFile(path)),
                eslintrc: getEnabledRules(
                  await eslintrc.calculateConfigForFile(path),
                ),
              });
            }
          }
          process.stdout.write(JSON.stringify(output));
        })().catch(error => {
          console.error(error);
          process.exit(1);
        });
      `,
    });

    const newlineAfterImportOptions = [
      { blankLine: 'always', prev: 'import', next: '*' },
      { blankLine: 'any', prev: 'import', next: 'import' },
      { blankLine: 'always', prev: 'import', next: 'expression' },
      { blankLine: 'any', prev: 'expression', next: '*' },
    ];
    const results: {
      name: string;
      flat: object;
      eslintrc: Record<string, unknown>;
    }[] = JSON.parse(
      execFileSync(
        process.execPath,
        [
          mockDir.resolve('compare.js'),
          require.resolve('../config/flat-factory'),
          require.resolve('../config/factory'),
          require.resolve('eslint'),
        ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      ),
    );
    expect(results).toHaveLength(24);
    for (const { name, flat, eslintrc } of results) {
      const { 'import/newline-after-import': importRule, ...rules } = eslintrc;
      expect(importRule).toEqual([2]);
      expect({ name, rules: flat }).toEqual({
        name,
        rules: {
          ...rules,
          'padding-line-between-statements': [2, ...newlineAfterImportOptions],
        },
      });
    }
  }, 60_000);
});
