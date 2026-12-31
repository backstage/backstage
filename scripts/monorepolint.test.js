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

test('fix links workspace plugins and updates package files only in fix mode', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'backstage-fix-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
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
      repository: { type: 'git', url: 'https://example.com/repo' },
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
  const run = (...args) => {
    const result = spawnSync(
      process.execPath,
      [path.join(__dirname, 'fix.mjs'), ...args],
      { cwd, encoding: 'utf8' },
    );
    return { status: result.status, output: result.stdout + result.stderr };
  };
  const initial = snapshot();
  const check = run('--check');
  assert.match(check.output, /pluginPackages/);
  assert.notEqual(check.status, 0);
  assert.deepEqual(snapshot(), initial);
  const fix = run();
  assert.equal(fix.status, 0, fix.output);
  const fixed = snapshot();
  const [mod, plugin, lib] = fixed.slice(0, 3).map(text => JSON.parse(text));
  assert.equal(mod.backstage.pluginPackage, plugin.name);
  assert.equal(plugin.backstage.pluginId, 'foo');
  assert.deepEqual(plugin.backstage.pluginPackages, [plugin.name, lib.name]);
  assert.equal(plugin.sideEffects, false);
  assert.equal(plugin.repository.directory, 'plugins/foo');
  assert.deepEqual(plugin.typesVersions, {
    '*': { 'package.json': ['package.json'] },
  });
  assert.match(fixed[3], /cli-module-eslint\/config\/factory/);
  const clean = run('--check');
  assert.equal(clean.status, 0, clean.output);
  lib.backstage.peerModules = ['invalid'];
  fs.writeFileSync(manifests[2], JSON.stringify(lib));
  const invalid = run('--check');
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.output, /peerModules/);

  // The same workspace can contain ordinary packages and Backstage packages.
  delete mod.backstage;
  plugin.backstage = {};
  lib.backstage = { role: 'unknown' };
  [mod, plugin, lib].forEach((pkg, i) => {
    fs.writeFileSync(manifests[i], JSON.stringify(pkg));
  });
  const rules = pathToFileURL(require.resolve('@backstage/monorepolint-rules'));
  for (const publish of [false, true]) {
    fs.writeFileSync(
      path.join(cwd, '.monorepolint.config.mjs'),
      `import { recommended } from '${rules.href}';
       export default { rules: recommended({ publish: ${publish} }) };`,
    );
    const roles = run('--check');
    assert.notEqual(roles.status, 0);
    assert.match(roles.output, /Set backstage.role/);
    assert.match(roles.output, /Unknown backstage.role 'unknown'/);
    assert.doesNotMatch(roles.output, /foo-module-bar/);
  }
});

test('recommended requires an explicit publishing policy', async () => {
  const { recommended } = await import('@backstage/monorepolint-rules');
  assert.throws(() => recommended(), /publish/);
  assert.throws(() => recommended({ publish: 'false' }), /publish/);
  const local = recommended({ publish: false });
  assert.deepEqual(
    local.map(rule => rule.name),
    ['packageRole', 'packageExports', 'sideEffects', 'eslintFactoryPath'],
  );
  assert.deepEqual(
    recommended({ publish: true })
      .slice(local.length)
      .map(rule => rule.name),
    ['repository', 'pluginMetadata', 'peerModules'],
  );
});
