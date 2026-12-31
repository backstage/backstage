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

import { createRuleFactory } from '@monorepolint/rules';

const patterns = new Map([
  ['frontend-plugin', /plugin-(.*)/],
  ['frontend-plugin-module', /plugin-(.*)-module-/],
  ['backend-plugin', /plugin-(.*)-backend$/],
  ['backend-plugin-module', /plugin-(.*)-backend-module-/],
  ['common-library', /plugin-(.*)-common$/],
  ['web-library', /plugin-(.*)-(?:react|test-utils)/],
  ['node-library', /plugin-(.*)-(?:node|backend)-?/],
]);

const packageRoles = new Set([
  ...patterns.keys(),
  'frontend',
  'frontend-dynamic-container',
  'backend',
  'cli',
  'cli-module',
]);

export const packageRole = createRuleFactory({
  name: 'packageRole',
  validateOptions() {},
  check(ctx) {
    const { backstage } = ctx.getPackageJson();
    if (backstage === undefined || packageRoles.has(backstage?.role)) {
      return;
    }
    ctx.addError({
      file: ctx.getPackageJsonPath(),
      message: backstage?.role
        ? `Unknown backstage.role '${backstage.role}'`
        : 'Set backstage.role when declaring Backstage metadata',
    });
  },
});

// Modules may target a core plugin installed from npm outside the workspace.
const frontendPlugins = new Set([
  'app',
  'auth',
  'catalog',
  'kubernetes',
  'notifications',
  'scaffolder',
  'search',
  'signals',
  'techdocs',
]);
const backendPlugins = new Set([
  ...frontendPlugins,
  'events',
  'permission',
  'proxy',
]);

export const pluginMetadata = createRuleFactory({
  name: 'pluginMetadata',
  validateOptions() {},
  async check(ctx) {
    const workspace = ctx.getWorkspaceContext();
    if (ctx !== workspace) return;

    // Infer all IDs before resolving modules, regardless of workspace order.
    const packages = [];
    const plugins = new Map();
    for (const dir of await workspace.getWorkspacePackageDirs()) {
      const child = workspace.createChildContext(dir);
      const pkg = child.getPackageJson();
      const { role, pluginId } = pkg.backstage ?? {};
      if (!patterns.has(role)) {
        continue;
      }
      const file = child.getPackageJsonPath();
      const id =
        pluginId === undefined
          ? pkg.name.match(patterns.get(role))?.[1]
          : pluginId;
      if (id !== undefined && id !== null && typeof id !== 'string') {
        ctx.addError({
          file,
          message: 'Expected backstage.pluginId to be a string or null',
        });
        continue;
      }
      if (!id) {
        if (
          role.includes('plugin') &&
          !(role === 'frontend-plugin-module' && pluginId !== undefined)
        ) {
          ctx.addError({
            file,
            message: `Set backstage.pluginId for ${pkg.name}`,
          });
        }
        continue;
      }
      packages.push({ file, pkg, id });
      if (!role.endsWith('-module')) {
        const members = plugins.get(id) ?? [];
        members.push(pkg);
        plugins.set(id, members);
      }
    }

    for (const { file, pkg, id } of packages) {
      const { backstage } = pkg;
      const members = plugins.get(id) ?? [];
      const expected = { pluginId: id };
      if (backstage.role.endsWith('-module')) {
        const target = backstage.role.replace(/-module$/, '');
        const plugin = members.find(member => member.backstage.role === target);
        if (plugin) {
          expected.pluginPackage = plugin.name;
        } else if (target === 'backend-plugin' && backendPlugins.has(id)) {
          expected.pluginPackage = `@backstage/plugin-${id}-backend`;
        } else if (target === 'frontend-plugin' && frontendPlugins.has(id)) {
          expected.pluginPackage = `@backstage/plugin-${id}`;
        } else if (!backstage.pluginPackage) {
          ctx.addError({
            file,
            message: `Set backstage.pluginPackage for ${pkg.name}`,
          });
          continue;
        }
      } else {
        expected.pluginPackages = members.map(member => member.name).sort();
      }
      const fields = Object.keys(expected).filter(
        key => JSON.stringify(backstage[key]) !== JSON.stringify(expected[key]),
      );
      if (fields.length) {
        ctx.addError({
          file,
          message: `Update ${fields
            .map(key => `backstage.${key}`)
            .join(', ')} for ${pkg.name}`,
          fixer() {
            Object.assign(backstage, expected);
            ctx.host.writeJson(file, pkg);
          },
        });
      }
    }
  },
});
