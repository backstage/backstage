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

import { extname, join, posix, relative } from 'node:path';
import { createRuleFactory } from '@monorepolint/rules';

import { packageRole, pluginMetadata } from './pluginMetadata.mjs';

export { packageRole, pluginMetadata };

const scriptExtensions = new Set(['.js', '.jsx', '.ts', '.tsx', '.json']);

export const packageExports = createRuleFactory({
  name: 'packageExports',
  validateOptions() {},
  check(ctx) {
    const pkg = ctx.getPackageJson();
    if (!pkg.exports) return;
    const file = ctx.getPackageJsonPath();
    if (Array.isArray(pkg.exports)) {
      ctx.addError({
        file,
        message: 'Unexpected array in package.json exports',
      });
      return;
    }
    let exp = pkg.exports;
    if (typeof exp === 'string') {
      exp = { '.': exp };
    }
    if (typeof exp !== 'object') return;
    if (!exp['./package.json']) {
      exp = { ...exp, './package.json': './package.json' };
    }

    const entries = {};
    for (const [key, value] of Object.entries(exp)) {
      if (key === '.') continue;
      const target = typeof value === 'string' ? value : value?.default;
      const types = typeof value?.types === 'string' ? value.types : undefined;
      if (
        types !== undefined ||
        (typeof target === 'string' && scriptExtensions.has(extname(target)))
      ) {
        entries[key.replace(/^\.\//, '')] = [
          (types ?? target).replace(/^\.\//, ''),
        ];
      }
    }

    const typesVersions = Object.keys(entries).length
      ? { '*': entries }
      : undefined;
    const legacyFields = ['main', 'module', 'browser', 'types'].filter(
      key => pkg.publishConfig?.[key],
    );
    if (
      exp === pkg.exports &&
      !legacyFields.length &&
      JSON.stringify(pkg.typesVersions) === JSON.stringify(typesVersions)
    ) {
      return;
    }
    ctx.addError({
      file,
      message: 'Synchronize exports, typesVersions and publishConfig',
      fixer() {
        pkg.exports = exp;
        for (const key of legacyFields) {
          delete pkg.publishConfig[key];
        }
        if (pkg.typesVersions || !typesVersions) {
          pkg.typesVersions = typesVersions;
          ctx.host.writeJson(file, pkg);
        } else {
          // Keep the new field next to exports.
          const fields = Object.entries(pkg);
          fields.splice(Object.keys(pkg).indexOf('exports') + 1, 0, [
            'typesVersions',
            typesVersions,
          ]);
          ctx.host.writeJson(file, Object.fromEntries(fields));
        }
      },
    });
  },
});

export const sideEffects = createRuleFactory({
  name: 'sideEffects',
  validateOptions() {},
  check(ctx) {
    const pkg = ctx.getPackageJson();
    if (
      'sideEffects' in pkg ||
      ![
        'web-library',
        'common-library',
        'frontend-plugin',
        'frontend-plugin-module',
      ].includes(pkg.backstage?.role)
    ) {
      return;
    }
    const file = ctx.getPackageJsonPath();
    ctx.addError({
      file,
      message: 'Declare sideEffects for web and common packages',
      fixer() {
        const fields = Object.entries(pkg);
        fields.splice(Object.keys(pkg).indexOf('scripts'), 0, [
          'sideEffects',
          false,
        ]);
        ctx.host.writeJson(file, Object.fromEntries(fields));
      },
    });
  },
});

export const repository = createRuleFactory({
  name: 'repository',
  validateOptions() {},
  check(ctx) {
    const root = ctx.getWorkspaceContext();
    const repo = root.getPackageJson().repository;
    if (!repo) return;
    const pkg = ctx.getPackageJson();
    const type = repo.type || 'git';
    const directory = posix.join(
      repo.directory || '',
      relative(root.packageDir, ctx.packageDir),
    );
    const existing = pkg.repository;
    if (
      existing &&
      typeof existing !== 'string' &&
      (existing.type !== type ||
        existing.url !== repo.url ||
        existing.directory === directory)
    ) {
      return;
    }
    const file = ctx.getPackageJsonPath();
    ctx.addError({
      file,
      message: `Expected repository directory '${directory}'`,
      fixer() {
        if (existing && typeof existing === 'object') {
          existing.directory = directory;
          ctx.host.writeJson(file, pkg);
        } else {
          const fields = Object.entries(pkg).filter(
            ([key]) => key !== 'repository',
          );
          fields.splice(
            fields.findIndex(([key]) => key === 'backstage'),
            0,
            ['repository', { type, url: repo.url, directory }],
          );
          ctx.host.writeJson(file, Object.fromEntries(fields));
        }
      },
    });
  },
});

export const peerModules = createRuleFactory({
  name: 'peerModules',
  validateOptions() {},
  check(ctx) {
    const { role, peerModules: peers } = ctx.getPackageJson().backstage ?? {};
    if (!role || peers === undefined) return;
    const file = ctx.getPackageJsonPath();
    if (role !== 'frontend-plugin' && role !== 'backend-plugin') {
      ctx.addError({
        file,
        message:
          'Only frontend and backend plugins may declare backstage.peerModules',
      });
    } else if (
      !Array.isArray(peers) ||
      peers.some(name => typeof name !== 'string' || !name)
    ) {
      ctx.addError({
        file,
        message:
          'Expected backstage.peerModules to be an array of non-empty package names',
      });
    }
  },
});

export const eslintFactoryPath = createRuleFactory({
  name: 'eslintFactoryPath',
  validateOptions() {},
  check(ctx) {
    const file = join(ctx.packageDir, '.eslintrc.js');
    if (!ctx.host.exists(file)) return;
    const text = ctx.host.readFile(file, { encoding: 'utf8' });
    const oldPath = '@backstage/cli/config/eslint-factory';
    const newPath = '@backstage/cli-module-eslint/config/factory';
    if (text.includes(oldPath)) {
      ctx.addError({
        file,
        message: `Load the ESLint config from ${newPath}`,
        fixer: () =>
          ctx.host.writeFile(file, text.replaceAll(oldPath, newPath), {
            encoding: 'utf8',
          }),
      });
    }
  },
});

export function recommended(options) {
  if (typeof options?.publish !== 'boolean') {
    throw new TypeError(
      'Set publish to true or false in recommended({ publish })',
    );
  }

  const rules = [
    packageRole({}),
    packageExports({}),
    sideEffects({}),
    eslintFactoryPath({}),
  ];
  if (options.publish) {
    rules.push(
      repository({}),
      pluginMetadata({ includeWorkspaceRoot: true }),
      peerModules({}),
    );
  }
  return rules;
}
