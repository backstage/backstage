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
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');

test('lint:repo checks workspace metadata and fix updates it', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'backstage-fix-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const { scripts } = require('../package.json');
  const config = pathToFileURL(
    path.resolve(__dirname, '../.monorepolint.config.mjs'),
  );
  fs.writeFileSync(
    path.join(cwd, '.monorepolint.config.mjs'),
    `export { default } from '${config.href}'`,
  );
  fs.writeFileSync(
    path.join(cwd, 'package.json'),
    JSON.stringify({
      name: 'root',
      private: true,
      workspaces: ['plugins/*'],
      scripts: { fix: scripts.fix, 'lint:repo': scripts['lint:repo'] },
      repository: 'https://example.com/repo',
    }),
  );
  const manifests = [
    ['foo-module-bar', 'frontend-plugin-module'],
    ['foo', 'frontend-plugin'],
    ['foo-react', 'web-library'],
  ].map(([name, role]) => {
    const dir = path.join(cwd, 'plugins', name);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'package.json');
    fs.writeFileSync(
      file,
      JSON.stringify({
        name: `@test/plugin-${name}`,
        version: '1.0.0',
        private: true,
        backstage: { role },
        exports: './src/index.ts',
        scripts: {},
      }),
    );
    return file;
  });
  const eslint = path.join(cwd, 'plugins/foo/.eslintrc.js');
  fs.writeFileSync(eslint, "require('@backstage/cli/config/eslint-factory')");
  const snapshot = () =>
    [...manifests, eslint].map(file => fs.readFileSync(file, 'utf8'));
  const run = script => {
    const bin = path.resolve(__dirname, '../node_modules/.bin');
    const result = spawnSync(process.execPath, ['--run', script], {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
      },
    });
    return { status: result.status, output: result.stdout + result.stderr };
  };
  const initial = snapshot();
  const check = run('lint:repo');
  assert.match(check.output, /pluginPackages/);
  assert.notEqual(check.status, 0);
  assert.deepEqual(snapshot(), initial);
  const fix = run('fix');
  assert.equal(fix.status, 0, fix.output);
  const fixed = snapshot();
  const [mod, plugin, lib] = fixed.slice(0, 3).map(text => JSON.parse(text));
  assert.equal(mod.backstage.pluginPackage, plugin.name);
  assert.equal(plugin.backstage.pluginId, 'foo');
  assert.deepEqual(plugin.backstage.pluginPackages, [plugin.name, lib.name]);
  assert.equal(plugin.sideEffects, false);
  assert.deepEqual(plugin.repository, {
    type: 'git',
    url: 'https://example.com/repo',
    directory: 'plugins/foo',
  });
  assert.deepEqual(plugin.typesVersions, {
    '*': { 'package.json': ['package.json'] },
  });
  assert.match(fixed[3], /cli-module-eslint\/config\/factory/);
  const clean = run('lint:repo');
  assert.equal(clean.status, 0, clean.output);
  // A workspace without a repository still gets plugin metadata.
  const rootFile = path.join(cwd, 'package.json');
  const root = JSON.parse(fs.readFileSync(rootFile, 'utf8'));
  delete root.repository;
  fs.writeFileSync(rootFile, JSON.stringify(root));
  delete plugin.repository;
  delete plugin.backstage.pluginId;
  fs.writeFileSync(manifests[1], JSON.stringify(plugin));
  const local = run('fix');
  assert.equal(local.status, 0, local.output);
  const updated = JSON.parse(fs.readFileSync(manifests[1], 'utf8'));
  assert.equal(updated.repository, undefined);
  assert.equal(updated.backstage.pluginId, 'foo');

  lib.backstage.peerModules = ['invalid'];
  fs.writeFileSync(manifests[2], JSON.stringify(lib));
  const invalid = run('lint:repo');
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.output, /peerModules/);

  // The same workspace can contain ordinary packages and Backstage packages.
  delete mod.backstage;
  plugin.backstage = {};
  lib.backstage = { role: 'unknown' };
  [mod, plugin, lib].forEach((pkg, i) => {
    fs.writeFileSync(manifests[i], JSON.stringify(pkg));
  });
  const roles = run('lint:repo');
  assert.notEqual(roles.status, 0);
  assert.match(roles.output, /Set backstage.role/);
  assert.match(roles.output, /Unknown backstage.role 'unknown'/);
  assert.doesNotMatch(roles.output, /foo-module-bar/);
});
