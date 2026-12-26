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
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

interface OxlintOverride {
  files: string[];
  plugins?: string[];
  rules?: Record<string, unknown>;
}
const rootDir = path.resolve(__dirname, '../../../..');
interface OxlintConfig {
  categories: Record<string, string | number>;
  ignorePatterns: string[];
  jsPlugins: (string | { name: string; specifier: string })[];
  options: Record<string, unknown>;
  overrides: OxlintOverride[];
  plugins: string[];
  rules: Record<string, unknown>;
}
interface OxlintFactory {
  (dir: string, extraConfig?: Record<string, unknown>): OxlintConfig;
  createConfig(
    dir: string,
    extraConfig?: Record<string, unknown>,
  ): OxlintConfig;
  createConfigForRole(
    dir: string,
    role: string,
    extraConfig?: Record<string, unknown>,
  ): OxlintConfig;
  createPackageConfig(
    dir: string,
    extraConfig?: Record<string, unknown>,
  ): OxlintConfig;
}
interface OxlintReport {
  diagnostics: { code: string; filename: string }[];
  number_of_files: number;
}

const PACKAGE_DIR = path.resolve(__dirname, '../..');
const BASE_PLUGINS = [
  'eslint',
  'typescript',
  'unicorn',
  'oxc',
  'import',
  'promise',
];
const factory = require('../../config/factory') as OxlintFactory;
const backstageRules = require('@backstage/eslint-plugin').rules as Record<
  string,
  { create?: unknown }
>;

function expectRegisteredBackstageRules(config: OxlintConfig, count: number) {
  const ruleIds = [
    ...Object.keys(config.rules),
    ...config.overrides.flatMap(override => Object.keys(override.rules ?? {})),
  ].filter(ruleId => ruleId.startsWith('backstage/'));
  expect(ruleIds).toHaveLength(count);
  for (const ruleId of ruleIds) {
    expect(backstageRules[ruleId.slice('backstage/'.length)]).toEqual(
      expect.objectContaining({ create: expect.any(Function) }),
    );
  }
}

function runOxlint(
  configFile: string,
  cwd: string,
  files: string[],
  extraArgs: string[] = [],
): { status: number | null; report: OxlintReport; stderr: string } {
  const bin = path.resolve(
    path.dirname(require.resolve('oxlint/package.json')),
    'bin/oxlint',
  );
  const result = spawnSync(
    process.execPath,
    [
      bin,
      '--config',
      configFile,
      '--disable-nested-config',
      '--format',
      'json',
      ...extraArgs,
      ...files,
    ],
    {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        // Oxlint resolves the tsgolint executable from the working
        // directory or PATH; fixture directories have neither.
        PATH: [
          path.resolve(rootDir, 'node_modules/.bin'),
          process.env.PATH,
        ].join(path.delimiter),
      },
    },
  );
  if (result.error) {
    throw result.error;
  }
  let report: OxlintReport;
  try {
    report = JSON.parse(result.stdout) as OxlintReport;
  } catch (error) {
    throw new Error(
      `Oxlint did not return JSON. stdout: ${result.stdout}\nstderr: ${result.stderr}`,
      { cause: error },
    );
  }
  return { report, status: result.status, stderr: result.stderr };
}

const findGeneratedOverride = (overrides: OxlintOverride[]) =>
  overrides.find(override =>
    override.files.some(file => file.includes('/generated/')),
  );

function codesFor(report: OxlintReport, basename: string): string[] {
  return report.diagnostics
    .filter(item => path.basename(item.filename) === basename)
    .map(item => item.code);
}

describe('Oxlint configuration factory', () => {
  it('uses export mounts supported by the package builder', () => {
    const {
      exports,
      files,
      publishConfig,
      typesVersions,
    } = require('../../package.json');
    expect(typesVersions['*']).toEqual({
      factory: ['config/factory.ts'],
      'package.json': ['package.json'],
    });
    expect(exports['./factory']).toBe('./config/factory.ts');
    expect(publishConfig.exports['./factory']).toEqual({
      default: './dist/factory.cjs.js',
      types: './dist/factory.d.ts',
    });
    expect(files).toContain('config');
    for (const [mount, source] of Object.entries(exports)) {
      if (/\.[jt]sx?$/.test(source as string)) {
        expect(mount.slice(2)).not.toContain('/');
      }
    }
  });

  it('loads the published factory from node_modules using native Node.js', () => {
    const workspace = mkdtempSync(path.join(os.tmpdir(), 'oxlint-published-'));
    const installed = path.join(
      workspace,
      'node_modules/@backstage/cli-module-oxlint',
    );
    const manifest = require('../../package.json');

    try {
      mkdirSync(path.join(installed, 'dist'), { recursive: true });
      cpSync(path.join(PACKAGE_DIR, 'config'), path.join(installed, 'config'), {
        recursive: true,
      });
      writeFileSync(
        path.join(installed, 'package.json'),
        JSON.stringify({ ...manifest, ...manifest.publishConfig }),
      );
      const compiled = ts.transpileModule(
        readFileSync(path.join(PACKAGE_DIR, 'config/factory.ts'), 'utf8'),
        {
          compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2024,
          },
        },
      );
      writeFileSync(
        path.join(installed, 'dist/factory.cjs.js'),
        compiled.outputText,
      );
      for (const dependency of [
        '@backstage/eslint-plugin',
        'eslint-plugin-notice',
      ]) {
        symlinkSync(
          path.dirname(require.resolve(`${dependency}/package.json`)),
          path.join(workspace, 'node_modules', dependency),
          process.platform === 'win32' ? 'junction' : 'dir',
        );
      }
      writeFileSync(
        path.join(workspace, 'package.json'),
        JSON.stringify({ backstage: { role: 'backend' }, name: 'fixture' }),
      );

      const result = spawnSync(
        process.execPath,
        [
          '-e',
          `
        const assert = require('node:assert/strict');
        const factory = require('@backstage/cli-module-oxlint/factory');
        assert.equal(factory, factory.createPackageConfig);
        assert.equal(typeof factory.createConfig, 'function');
        assert.equal(typeof factory.createConfigForRole, 'function');
        console.log(JSON.stringify(['backstage', 'strict'].map(preset =>
          factory(process.cwd(), { preset }),
        )));
      `,
        ],
        { cwd: workspace, encoding: 'utf8' },
      );

      expect(result.stderr).toBe('');
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual(
        ['backstage', 'strict'].map(preset => factory(workspace, { preset })),
      );

      const configFile = path.join(workspace, '.oxlintrc.js');
      writeFileSync(
        configFile,
        "module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, { options: { typeAware: false, typeCheck: false } });\n",
      );
      writeFileSync(path.join(workspace, 'input.js'), 'debugger;\n');
      const lint = runOxlint(configFile, workspace, ['input.js']);
      expect(lint.status).toBe(1);
      expect(codesFor(lint.report, 'input.js')).toContain(
        'eslint(no-debugger)',
      );
    } finally {
      rmSync(workspace, { force: true, recursive: true });
    }
  });

  it('exports the CommonJS package factory and named factory methods', () => {
    const publicFactory =
      require('@backstage/cli-module-oxlint/factory') as OxlintFactory;
    expect(publicFactory).toBe(factory);
    expect(publicFactory === publicFactory.createPackageConfig).toBe(true);
    expect(typeof publicFactory.createConfig).toBe('function');
    expect(typeof publicFactory.createConfigForRole).toBe('function');
    expect(factory.createConfig(PACKAGE_DIR).plugins).toEqual(BASE_PLUGINS);
    // Type awareness is on in every preset, through oxlint-tsgolint
    expect(factory.createConfig(PACKAGE_DIR).options).toMatchObject({
      typeAware: true,
      typeCheck: true,
    });

    const config = publicFactory(PACKAGE_DIR, {
      ignorePatterns: ['templates/**'],
      plugins: ['jest'],
      rules: { 'custom/rule': 'error', 'import/no-duplicates': 'off' },
    });
    expect(config.plugins).toEqual([...BASE_PLUGINS, 'node', 'jest']);
    expect(config.rules).toMatchObject({
      'backstage/no-undeclared-imports': 'error',
      'custom/rule': 'error',
      eqeqeq: 'error',
      'import/no-duplicates': 'off',
      'new-cap': ['error', { capIsNew: false }],
      'no-console': 'off',
      'no-var': 'error',
    });
    expect(config.ignorePatterns).toContain('templates/**');
    expect(config).not.toHaveProperty('preset');
    expectRegisteredBackstageRules(config, 7);
    for (const preset of ['agentic', 'compatibility']) {
      expect(() => factory(PACKAGE_DIR, { preset })).toThrow(
        `Unknown Oxlint preset: ${preset}`,
      );
    }
    expect(config.overrides).toHaveLength(2);
    const generatedFiles = ['ts', 'tsx', 'mts', 'cts'].map(
      extension => `**/src/**/generated/**/*.${extension}`,
    );
    const generatedUnusedVars = {
      args: 'none',
      argsIgnorePattern: '^_',
      fix: { imports: 'safe-fix' },
      vars: 'all',
      varsIgnorePattern: '^_',
    };
    const jsUnusedVars = [
      'error',
      {
        args: 'after-used',
        argsIgnorePattern: '^_',
        ignoreRestSiblings: true,
        vars: 'all',
      },
    ];
    // Unused variable checking for TypeScript is delegated to the compiler
    // By the ESLint factory, so the rule only covers plain JavaScript.
    expect(config.overrides[0]).toEqual({
      files: ['**/*.js', '**/*.cjs', '**/*.mjs'],
      rules: { 'no-unused-vars': jsUnusedVars },
    });
    expect(config.overrides[1]).toEqual({
      files: generatedFiles,
      rules: {
        'import/newline-after-import': 'error',
        'no-unused-vars': ['error', generatedUnusedVars],
      },
    });
    // Generated files follow the package's own rule settings, and come after
    // Package overrides so that broader globs keep the generator fixes.
    const packageOverride = {
      files: ['src/**'],
      rules: { 'no-unused-vars': ['error', { args: 'all' }] },
    };
    expect([
      ...factory.createConfigForRole(PACKAGE_DIR, 'node-library', {
        overrides: [packageOverride],
        rules: {
          'import/newline-after-import': 'off',
          'no-unused-vars': ['warn', { varsIgnorePattern: '^unused' }],
        },
      }).overrides,
    ]).toEqual([
      packageOverride,
      {
        files: ['**/*.js', '**/*.cjs', '**/*.mjs'],
        rules: { 'no-unused-vars': jsUnusedVars },
      },
      {
        files: generatedFiles,
        rules: {
          'no-unused-vars': [
            'warn',
            { ...generatedUnusedVars, varsIgnorePattern: '^unused' },
          ],
        },
      },
    ]);
    // Generated file rules no longer depend on rule categories: the
    // generators rely on them, so they stay on.
    expect(
      findGeneratedOverride(
        factory.createConfigForRole(PACKAGE_DIR, 'node-library', {
          categories: { correctness: 'warn' },
        }).overrides,
      )?.rules?.['no-unused-vars'],
    ).toEqual(['error', generatedUnusedVars]);
    expect(
      findGeneratedOverride(
        factory.createConfigForRole(PACKAGE_DIR, 'node-library', {
          categories: { correctness: 'off' },
        }).overrides,
      )?.rules,
    ).toEqual({
      'import/newline-after-import': 'error',
      'no-unused-vars': ['error', generatedUnusedVars],
    });
    for (const name of ['eslint/no-unused-vars', 'typescript/no-unused-vars']) {
      expect(
        findGeneratedOverride(
          factory.createConfigForRole(PACKAGE_DIR, 'node-library', {
            rules: { [name]: 'off' },
          }).overrides,
        )?.rules,
      ).toEqual({ 'import/newline-after-import': 'error' });
    }
    expect(
      factory.createConfigForRole(PACKAGE_DIR, 'node-library', {
        rules: {
          'import/newline-after-import': 'off',
          'no-unused-vars': 'off',
        },
      }).overrides,
    ).toHaveLength(1); // Only the JavaScript unused-vars override remains
  });

  it('uses a package role and rejects packages without one', () => {
    const tempDir = mkdtempSync(path.join(os.tmpdir(), 'oxlint-factory-role-'));
    try {
      writeFileSync(
        path.join(tempDir, 'package.json'),
        JSON.stringify({
          backstage: { role: 'frontend-plugin' },
          name: 'frontend',
        }),
      );
      const config = factory.createPackageConfig(tempDir);
      expect(config.plugins).toEqual([...BASE_PLUGINS, 'react', 'jsx-a11y']);
      expect(config.rules).toMatchObject({
        'jsx-a11y/alt-text': 'error',
        'no-console': 'error',
        'react/exhaustive-deps': 'error',
        'react/rules-of-hooks': 'error',
      });
      // Backend roles relax new-cap for constructor-style factories such as
      // express.Router(); frontend roles keep the default.
      expect(config.rules['new-cap']).toBe('error');
      expect(config.overrides).toHaveLength(2);
      // The consumer decides which test framework lint plugin to enable;
      // No test-framework plugin is added by default
      expect(
        config.overrides.some(override =>
          (override as { plugins?: string[] }).plugins?.includes('jest'),
        ),
      ).toBe(false);

      writeFileSync(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ name: 'no-role' }),
      );
      expect(() => factory.createPackageConfig(tempDir)).toThrow(
        'does not have a backstage.role',
      );
    } finally {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  it('enables native restrictions in the strict preset', () => {
    const inputOverrideRules = Object.freeze({ 'custom/test': 'warn' });
    const inputOverride = Object.freeze({
      files: ['**/*.test.js'],
      rules: inputOverrideRules,
    });
    const inputOverrides = Object.freeze([inputOverride]);
    const config = factory.createConfig(PACKAGE_DIR, {
      categories: { style: 'warn' },
      overrides: inputOverrides,
      preset: 'strict',
      rules: {
        'custom/rule': 'warn',
        'no-restricted-imports': ['warn', { paths: ['lodash'] }],
        'no-restricted-properties': ['warn', { property: 'trim' }],
      },
    });

    expect(config).not.toHaveProperty('preset');
    expectRegisteredBackstageRules(config, 7);
    expect(config.options).toMatchObject({
      reportUnusedDisableDirectives: 'error',
      typeAware: true,
      typeCheck: true,
    });
    expect(config.categories).toMatchObject({ style: 'error' });
    expect(config.rules).toMatchObject({
      'custom/rule': 'error',
    });
    expect(config.rules['no-restricted-imports']).toEqual([
      'error',
      {
        paths: [
          'lodash',
          expect.objectContaining({
            importNames: ['default'],
            name: 'react',
          }),
          expect.objectContaining({
            importNames: ['default'],
            name: 'winston',
          }),
        ],
      },
    ]);
    expect(config.rules['no-restricted-properties']).toEqual([
      'error',
      { property: 'trim' },
      expect.objectContaining({ property: 'toLowerCase' }),
      expect.objectContaining({ property: 'toUpperCase' }),
    ]);
    expect(config.overrides[0]?.rules).toEqual({
      'custom/test': 'error',
    });
    expect(inputOverride.rules).toBe(inputOverrideRules);
    expect(inputOverrideRules).toEqual({ 'custom/test': 'warn' });
    expect(Object.isFrozen(inputOverrideRules)).toBe(true);
    for (const severity of ['off', 0, 'allow']) {
      expect(() =>
        factory.createConfig(PACKAGE_DIR, {
          categories: { correctness: severity },
          preset: 'strict',
        }),
      ).toThrow('The strict preset cannot disable the correctness category');
    }
    // Style only warns in strict, but it is on: disabling it is rejected
    // Like every other enabled category
    expect(() =>
      factory.createConfig(PACKAGE_DIR, {
        categories: { style: 'off' },
        preset: 'strict',
      }),
    ).toThrow('The strict preset cannot disable the style category');
    expect(() =>
      factory.createConfig(PACKAGE_DIR, {
        preset: 'strict',
        rules: { 'backstage/no-undeclared-imports': 'off' },
      }),
    ).toThrow(
      'The strict preset cannot disable backstage/no-undeclared-imports',
    );
    expect(() =>
      factory.createConfig(PACKAGE_DIR, {
        overrides: [
          {
            files: ['src/**'],
            rules: { 'backstage/no-undeclared-imports': 'off' },
          },
        ],
        preset: 'strict',
      }),
    ).toThrow(
      'The strict preset cannot disable backstage/no-undeclared-imports in an override',
    );
  });

  it('enforces strict import and property restrictions with native Oxlint rules', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'oxlint-strict-native-'));
    try {
      const source = path.join(dir, 'input.js');
      writeFileSync(
        source,
        "import React from 'react'; import * as winston from 'winston'; const value = 'A'.toLowerCase('en-US'); void React; void winston; void value;\n",
      );
      const configs = ['backstage', 'strict'].map(preset => {
        const file = path.join(dir, `${preset}.json`);
        writeFileSync(
          file,
          JSON.stringify(factory.createConfig(PACKAGE_DIR, { preset })),
        );
        return runOxlint(file, dir, [source]);
      });
      expect(codesFor(configs[0].report, 'input.js')).not.toContain(
        'eslint(no-restricted-imports)',
      );
      expect(codesFor(configs[1].report, 'input.js')).toEqual(
        expect.arrayContaining([
          'eslint(no-restricted-imports)',
          'eslint(no-restricted-properties)',
        ]),
      );
      expect(
        codesFor(configs[1].report, 'input.js').filter(
          code => code === 'eslint(no-restricted-imports)',
        ),
      ).toHaveLength(2);
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });

  it('activates native rules only in intended role and test intersections', () => {
    const workspace = mkdtempSync(
      path.join(os.tmpdir(), 'oxlint-factory-native-'),
    );
    const packageDirs = {
      backend: path.join(workspace, 'packages/backend'),
      frontend: path.join(workspace, 'packages/frontend'),
    };
    const nodeModules = path.resolve(__dirname, '../../../../node_modules');
    const factoryUsage =
      "module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, { overrides: [{ files: ['**/*.test.*'], plugins: ['jest'], rules: { 'jest/no-focused-tests': 'error' } }] });\n";

    try {
      writeFileSync(
        path.join(workspace, 'package.json'),
        JSON.stringify({
          name: 'oxlint-factory-workspace',
          private: true,
          workspaces: ['packages/*'],
        }),
      );
      writeFileSync(path.join(workspace, 'yarn.lock'), '');
      symlinkSync(
        nodeModules,
        path.join(workspace, 'node_modules'),
        process.platform === 'win32' ? 'junction' : 'dir',
      );
      for (const [name, packageDir] of Object.entries(packageDirs)) {
        const role = name === 'frontend' ? 'frontend-plugin' : 'backend-plugin';
        mkdirSync(path.join(packageDir, 'src'), { recursive: true });
        writeFileSync(
          path.join(packageDir, 'package.json'),
          JSON.stringify({
            backstage: { role },
            dependencies: { react: '^18.0.0' },
            name: `@internal/${name}`,
          }),
        );
        writeFileSync(path.join(packageDir, '.oxlintrc.js'), factoryUsage);
      }

      const frontendDir = packageDirs.frontend;
      const frontendSrc = path.join(frontendDir, 'src');
      const frontendFiles = [
        'app.jsx',
        'app.test.jsx',
        'not-test.js',
        'node-only.js',
        'imports.js',
        'promise.js',
        'unicorn.js',
        'async-promise.js',
        'base.js',
        'types.ts',
        'hook.js',
        'hook.ts',
      ].map(file => path.join(frontendSrc, file));
      writeFileSync(
        frontendFiles[0],
        'const items = [1, 2]; export const App = () => <>{items.map(item => <img src="x" />)}</>;\n',
      );
      writeFileSync(
        frontendFiles[1],
        'const items = [1, 2]; describe.only("focused", () => {}); export const App = () => <>{items.map(item => <img src="x" />)}</>;\n',
      );
      writeFileSync(
        frontendFiles[2],
        'describe.only("not a test", () => {});\n',
      );
      writeFileSync(
        frontendFiles[3],
        'const value = __dirname + "/file"; export { value };\n',
      );
      writeFileSync(
        frontendFiles[4],
        "import one from './module.js'; import two from './module.js'; export { one, two };\n",
      );
      writeFileSync(
        frontendFiles[5],
        'Promise.resolve(1).then(value => Promise.resolve(value)).catch(() => {});\n',
      );
      writeFileSync(
        frontendFiles[6],
        'const values = new Array(1); export { values };\n',
      );
      writeFileSync(
        frontendFiles[7],
        'new Promise(async resolve => resolve(1));\n',
      );
      writeFileSync(
        frontendFiles[8],
        'function unreachable() { return 1; debugger; } export { unreachable };\n',
      );
      writeFileSync(
        frontendFiles[9],
        'const enum Color { Red } const value: any = Color.Red; export { value };\n',
      );
      for (const file of frontendFiles.slice(10)) {
        writeFileSync(
          file,
          "import { useEffect, useState } from 'react';\nexport function useWidget(flag) { if (flag) useState(0); useEffect(() => { console.log(flag); }, []); }\n",
        );
      }

      const backendDir = packageDirs.backend;
      const backendSrc = path.join(backendDir, 'src');
      const backendFiles = ['app.jsx', 'app.test.jsx', 'path.js'].map(file =>
        path.join(backendSrc, file),
      );
      writeFileSync(
        backendFiles[0],
        'import { useState } from \'react\'; export function App(active) { if (active) useState(0); return <img src="x" />; }\n',
      );
      writeFileSync(
        backendFiles[1],
        'describe.only("focused", () => {}); const value = __dirname + "/file"; export const App = () => <img src="x" />; export { value };\n',
      );
      writeFileSync(
        backendFiles[2],
        'const value = __dirname + "/file"; export { value };\n',
      );

      const frontendConfig = path.join(frontendDir, '.oxlintrc.js');
      const backendConfig = path.join(backendDir, '.oxlintrc.js');
      const frontend = runOxlint(frontendConfig, frontendDir, frontendFiles);
      const frontendOffConfig = path.join(frontendDir, 'frontend-off.json');
      writeFileSync(
        frontendOffConfig,
        JSON.stringify(
          factory.createConfigForRole(PACKAGE_DIR, 'frontend-plugin', {
            rules: { 'jsx-a11y/alt-text': 'off' },
          }),
        ),
      );
      const frontendOff = runOxlint(frontendOffConfig, frontendDir, [
        frontendFiles[0],
      ]);
      const backend = runOxlint(backendConfig, backendDir, backendFiles);
      expect(frontend.status).toBe(1);
      expect(frontend.report.number_of_files).toBe(frontendFiles.length);
      expect(frontend.stderr).toBe('');
      // Jsx-key is a strict-preset rule; the base preset matches the ESLint
      // factory, which does not include it
      expect(codesFor(frontend.report, 'app.jsx')).toEqual(
        expect.arrayContaining(['jsx-a11y(alt-text)']),
      );
      expect(codesFor(frontend.report, 'app.jsx')).not.toContain(
        'react(jsx-key)',
      );
      expect(codesFor(frontend.report, 'app.test.jsx')).toEqual(
        expect.arrayContaining([
          'jsx-a11y(alt-text)',
          'jest(no-focused-tests)',
        ]),
      );
      expect(codesFor(frontend.report, 'not-test.js')).not.toContain(
        'jest(no-focused-tests)',
      );
      expect(codesFor(frontend.report, 'node-only.js')).not.toContain(
        'node(no-path-concat)',
      );
      // import/no-duplicates, promise/no-return-wrap, unicorn rules and the
      // Type-aware curios are not part of the ESLint factory; they only run
      // In the strict preset
      expect(codesFor(frontend.report, 'imports.js')).not.toContain(
        'import(no-duplicates)',
      );
      expect(codesFor(frontend.report, 'promise.js')).not.toContain(
        'promise(no-return-wrap)',
      );
      expect(codesFor(frontend.report, 'unicorn.js')).not.toContain(
        'unicorn(no-new-array)',
      );
      expect(codesFor(frontend.report, 'async-promise.js')).not.toContain(
        'eslint(no-async-promise-executor)',
      );
      expect(codesFor(frontend.report, 'base.js')).toEqual(
        expect.arrayContaining([
          'eslint(no-unreachable)',
          'eslint(no-debugger)',
        ]),
      );
      expect(codesFor(frontend.report, 'types.ts')).not.toContain(
        'oxc(no-const-enum)',
      );
      expect(codesFor(frontend.report, 'types.ts')).not.toContain(
        'typescript(no-explicit-any)',
      );
      for (const file of ['hook.js', 'hook.ts']) {
        expect(codesFor(frontend.report, file)).toEqual(
          expect.arrayContaining([
            'react-hooks(rules-of-hooks)',
            'react-hooks(exhaustive-deps)',
          ]),
        );
      }
      expect(frontendOff.report.number_of_files).toBe(1);
      expect(codesFor(frontendOff.report, 'app.jsx')).not.toContain(
        'jsx-a11y(alt-text)',
      );

      expect(backend.status).toBe(1);
      expect(backend.report.number_of_files).toBe(backendFiles.length);
      expect(backend.stderr).toBe('');
      expect(codesFor(backend.report, 'path.js')).not.toContain(
        'node(no-path-concat)',
      );
      expect(codesFor(backend.report, 'app.jsx')).not.toContain(
        'jsx-a11y(alt-text)',
      );
      expect(
        codesFor(backend.report, 'app.jsx').filter(code =>
          code.startsWith('react-hooks('),
        ),
      ).toEqual([]);
      expect(codesFor(backend.report, 'app.test.jsx')).toContain(
        'jest(no-focused-tests)',
      );
      expect(codesFor(backend.report, 'app.test.jsx')).not.toContain(
        'jsx-a11y(alt-text)',
      );
    } finally {
      rmSync(workspace, { force: true, recursive: true });
    }
  });
  it('fixes generated files fully and keeps unused TS declarations to tsc', () => {
    const packageDir = mkdtempSync(
      path.join(os.tmpdir(), 'oxlint-factory-generated-'),
    );
    // Generated code may leave arguments and `_` prefixed variables unused.
    // Type-aware lint resolves every import, so the mock imports point at
    // The real files below.
    const modelSource =
      "import { unused } from '../../../unused';\nimport { used } from '../../../used';\nexport const value = (request: string) => {\n  const _ignored = used;\n  return used;\n};\n";
    const handwrittenSource =
      "import { unused } from './unused';\nimport { used } from './used';\nexport const value = (request: string) => {\n  const _ignored = used;\n  return used;\n};\n";
    const files = [
      ['src/schema/generated/models/Model.ts', modelSource],
      ['src/handwritten.ts', handwrittenSource],
    ] as const;
    try {
      for (const [file, source] of files) {
        mkdirSync(path.dirname(path.join(packageDir, file)), {
          recursive: true,
        });
        writeFileSync(path.join(packageDir, file), source);
      }
      writeFileSync(
        path.join(packageDir, 'src/unused.ts'),
        'export const unused = 1;\n',
      );
      writeFileSync(
        path.join(packageDir, 'src/used.ts'),
        'export const used = 1;\n',
      );
      writeFileSync(
        path.join(packageDir, 'package.json'),
        JSON.stringify({ name: 'generated-fixture' }),
      );
      const configFile = path.join(packageDir, 'oxlintrc.json');
      writeFileSync(
        configFile,
        JSON.stringify(
          factory.createConfigForRole(PACKAGE_DIR, 'backend-plugin'),
        ),
      );

      const { report, stderr } = runOxlint(
        configFile,
        packageDir,
        files.map(([file]) => file),
        ['--fix'],
      );

      expect(stderr).toBe('');
      expect(readFileSync(path.join(packageDir, files[0][0]), 'utf8')).toBe(
        modelSource
          .replace("import { unused } from '../../../unused';\n", '')
          .replace("'../../../used';\n", "'../../../used';\n\n"),
      );
      expect(codesFor(report, 'Model.ts')).toEqual([]);
      // Outside generated files, unused variables in TypeScript are the
      // compiler's business, but import spacing still matches the ESLint
      // factory.
      expect(readFileSync(path.join(packageDir, files[1][0]), 'utf8')).toBe(
        handwrittenSource.replace("'./used';\n", "'./used';\n\n"),
      );
      expect(codesFor(report, 'handwritten.ts')).toEqual([]);
    } finally {
      rmSync(packageDir, { force: true, recursive: true });
    }
  });
});
