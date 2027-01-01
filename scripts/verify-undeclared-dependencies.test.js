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
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { afterEach, test } = require('node:test');

const SCRIPT = 'scripts/verify-undeclared-dependencies.js';
const temporaryDirectories = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

function createProject(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-undeclared-'));
  temporaryDirectories.push(root);

  const allFiles = {
    'package.json': { name: 'root', devDependencies: { typescript: '*' } },
    'tsconfig.json': { compilerOptions: { moduleResolution: 'bundler' } },
    '.gitignore': 'node_modules',
    'node_modules/@types/typed/package.json': {
      name: '@types/typed',
      version: '1.0.0',
      types: 'index.d.ts',
    },
    'node_modules/@types/typed/index.d.ts': 'export type A = string;',
    ...files,
  };
  for (const [file, content] of Object.entries(allFiles)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(
      path.join(root, file),
      typeof content === 'string' ? content : JSON.stringify(content),
    );
  }
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.copyFileSync(
    path.resolve(__dirname, '..', SCRIPT),
    path.join(root, SCRIPT),
  );
  fs.symlinkSync(
    path.dirname(require.resolve('typescript/package.json')),
    path.join(root, 'node_modules/typescript'),
    'junction',
  );
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  return root;
}

function run(root, ...args) {
  const { status, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  return {
    status,
    problems: stderr
      .split('\n')
      .filter(line => /^(root|a) /.test(line))
      .sort(),
  };
}

test('accepts declared dependencies', () => {
  const root = createProject({
    'packages/a/package.json': {
      name: 'a',
      exports: { '.': './src/index.ts' },
      dependencies: { runtime: '*' },
      devDependencies: { peer: '*', '@types/typed': '*' },
      peerDependencies: { peer: '*', optional: '*' },
      peerDependenciesMeta: { optional: { optional: true } },
    },
    'packages/a/src/index.ts': `
      /// <reference types="./local" />
      import fs from 'fs/promises';
      import 'node:path';
      import 'runtime/lib/file';
      import 'peer';
      import 'optional';
      import 'a';
      import { type A } from 'typed';
      export { type A } from 'typed';
      import type typed = require('typed');
      import './local';
      require.resolve('elsewhere', { paths: [] });
    `,
    'packages/a/templates/a.ts': `import 'not-checked';`,
    'packages/a/src/__fixtures__/a.ts': `import 'not-checked';`,
  });

  assert.deepEqual(run(root), { status: 0, problems: [] });
});

test('reports all kinds of undeclared dependencies', () => {
  const root = createProject({
    'scripts/tool.js': `require('root-tool');`,
    'packages/a/package.json': {
      name: 'a',
      peerDependencies: { peer: '*', '@types/typed': '*' },
      peerDependenciesMeta: { '@types/typed': { optional: true } },
    },
    'packages/a/bin/a': `#!/usr/bin/env node\nrequire('from-bin');`,
    'packages/a/src/index.ts': `
      /// <reference types="typed" />
      import 'static';
      export * from 'reexport';
      import old = require('import-equals');
      import('dynamic');
      require.resolve('process/browser');
      type T = import('type-import').T;
      declare module 'augmented' {}
      import 'peer';
      import 'a/internal';
    `,
    'packages/a/src/templates/a.ts': `import 'in-templates';`,
    'packages/a/src/index.test.ts': `jest.createMockFromModule('mocked');`,
    'packages/a/config.js': `
      /** @type {import('jsdoc-type').T} */
      const a = 1;
      /** @import { T } from 'jsdoc-tag' */
      const b = 2;
    `,
  });

  const undeclared = (name, file) =>
    `a imports '${name}' without declaring it (${file})`;
  assert.deepEqual(run(root), {
    status: 1,
    problems: [
      undeclared('augmented', 'src/index.ts'),
      undeclared('dynamic', 'src/index.ts'),
      undeclared('from-bin', 'bin/a'),
      undeclared('import-equals', 'src/index.ts'),
      undeclared('in-templates', 'src/templates/a.ts'),
      undeclared('jsdoc-tag', 'config.js'),
      undeclared('jsdoc-type', 'config.js'),
      undeclared('mocked', 'src/index.test.ts'),
      undeclared('process', 'src/index.ts'),
      undeclared('reexport', 'src/index.ts'),
      undeclared('static', 'src/index.ts'),
      undeclared('type-import', 'src/index.ts'),
      `a imports its peer dependency 'peer', which should also be in 'devDependencies' (src/index.ts)`,
      `a imports itself as 'a/internal', which its 'exports' don't include. Use a relative import instead (src/index.ts)`,
      `a uses the types of '@types/typed' without declaring it (src/index.ts)`,
      `root imports 'root-tool' without declaring it (scripts/tool.js)`,
    ].sort(),
  });
});

test('fixes dependencies that are only used in development', () => {
  const root = createProject({
    'packages/b/package.json': {
      name: 'b',
      devDependencies: { '@types/typed': '^1.0.0', 'test-tool': '^2.0.0' },
      dependencies: { runtime: '^3.0.0' },
    },
    'packages/a/package.json': { name: 'a', devDependencies: { zebra: '*' } },
    'packages/a/src/index.ts': `import { type A } from 'typed'; import 'runtime';`,
    'packages/a/src/index.test.ts': `import 'test-tool';`,
  });

  assert.deepEqual(run(root, '--fix'), {
    status: 1,
    problems: [`a imports 'runtime' without declaring it (src/index.ts)`],
  });
  assert.deepEqual(
    JSON.parse(
      fs.readFileSync(path.join(root, 'packages/a/package.json'), 'utf8'),
    ),
    {
      name: 'a',
      devDependencies: {
        '@types/typed': '^1.0.0',
        'test-tool': '^2.0.0',
        zebra: '*',
      },
    },
  );
});
