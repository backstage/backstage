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
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const yaml = require('yaml');
const {
  analyze,
  cycles,
  getMembership,
  loadPackages,
} = require('./analyze-package-groups');

test('every repository package belongs to exactly one package group', async () => {
  const root = path.resolve(__dirname, '..');
  const config = yaml.parse(
    fs.readFileSync(path.join(root, 'backstage-workspaces.yaml'), 'utf8'),
  );
  const { unassigned } = getMembership(config, await loadPackages(root));
  assert.deepEqual(
    unassigned,
    [],
    `Assign these packages in backstage-workspaces.yaml: ${unassigned.join(
      ', ',
    )}`,
  );
});

test('distinguishes source links, private helpers and published dependencies', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'package-groups-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const packages = new Map([
    ['api', { name: 'api', devDependencies: { plugin: 'workspace:*' } }],
    [
      'helper',
      { name: '@internal/helper', private: true, backstage: { inline: true } },
    ],
    [
      'plugin',
      {
        name: 'plugin',
        dependencies: { api: 'workspace:^', external: '^1.0.0' },
        peerDependencies: { api: '^1.0.0' },
        optionalDependencies: { helper2: 'workspace:*' },
      },
    ],
    ['helper2', { name: 'helper2', private: true }],
    [
      'demo',
      { name: 'demo', private: true, dependencies: { api: 'workspace:*' } },
    ],
    ['new', { name: 'new' }],
  ]);
  for (const dir of packages.keys()) {
    fs.mkdirSync(path.join(root, dir, 'src'), { recursive: true });
  }
  fs.writeFileSync(
    path.join(root, 'plugin/src/index.ts'),
    "export { a } from '@internal/helper';",
  );
  fs.writeFileSync(
    path.join(root, 'demo/src/index.ts'),
    "// import '@internal/helper';",
  );
  const groups = {
    framework: { packages: ['api', 'helper', 'helper2'] },
    feature: { packages: ['plugin'] },
    demo: { packages: ['demo'], localDependencies: ['*'] },
  };
  const { summary, edges, warnings } = analyze(root, { groups }, packages);
  assert.deepEqual(summary[0], {
    group: 'framework',
    public: 1,
    private: 2,
    dependencies: 1,
    dependents: 2,
    toReplace: 1,
  });
  assert.equal(summary[1].toReplace, 1);
  assert.equal(summary[2].toReplace, 0);
  assert.equal(edges.length, 6);
  assert.deepEqual(warnings, [
    'Unassigned package: new',
    'feature → framework: plugin → helper2 (optionalDependencies workspace:*)',
    'feature → framework: plugin → @internal/helper (inline)',
  ]);
  assert.deepEqual(cycles(edges), [['feature', 'framework']]);
  assert.deepEqual(cycles(edges.filter(e => e.kind !== 'devDependencies')), []);
});

test('rejects invalid group definitions before scanning sources', () => {
  const packages = new Map([['a', { name: 'a' }]]);
  function check(other) {
    return analyze(
      '.',
      { groups: { one: { packages: ['a'] }, two: other } },
      packages,
    );
  }
  assert.throws(() => check({ packages: ['a'] }), /listed twice/);
  assert.throws(
    () => check({ packages: ['unknown'] }),
    /Unknown package directory/,
  );
  assert.throws(
    () => check({ packages: ['a'], localDependencies: ['missing'] }),
    /Unknown local dependency/,
  );
  assert.throws(() => check({ packages: 'a' }), /array/);
});
