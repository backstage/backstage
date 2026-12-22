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

import { once } from 'node:events';
import { Worker } from 'node:worker_threads';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { collectModulePages } from './moduleHelp';
import pLimit from 'p-limit';
import { exploreCliHelpPages, parseHelpPage } from './runCliExtraction';

it('includes groups and commands when extracting help pages', () => {
  expect(
    parseHelpPage(`example-cli

USAGE:
  example-cli [flags...]
  example-cli <command>

GROUPS:
  repo        build, clean, lint, start, test, …
  package     example/

COMMANDS:
  info        Show information
  help        Display help for command

FLAGS:
  -h, --help  Show help
`),
  ).toEqual({
    usage: 'example-cli [flags...]',
    commands: ['help', 'info', 'package', 'repo'],
    options: ['-h, --help'],
    commandArguments: [],
  });
});

describe('CLI help discovery', () => {
  const dir = createMockDirectory();
  const pkg = { name: 'example', version: '1.0.0', main: 'index.js' };

  beforeEach(() => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      BACKSTAGE_CLI_REPORTS_GENERIC: '',
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not restart discovery when a module imports the reporter', async () => {
    // The published worker can load the reporter's workspace source while
    // inspecting its help. Importing that second copy must not exit the worker.
    const worker = new Worker(
      `
        require(${JSON.stringify(require.resolve('./moduleHelp'))});
        setImmediate(() => require('node:worker_threads').parentPort.postMessage('ready'));
      `,
      {
        eval: true,
        execArgv: [
          '-r',
          require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
        ],
        workerData: { type: 'backstage.cli.help', version: 1, modules: [] },
      },
    );
    const messages: unknown[] = [];
    worker.on('message', message => messages.push(message));
    await once(worker, 'exit');
    expect(messages).toEqual(['ready']);
  });

  it('shares one thread across packages and isolates the reporter', async () => {
    const cliNode = JSON.stringify(require.resolve('@backstage/cli-node'));
    const fixture = {
      'package.json': JSON.stringify(pkg),
      'index.js': `
        const { threadId } = require('node:worker_threads');
        const { createCliModule } = require(${cliNode});
        exports.default = createCliModule({
          packageJson: require('./package.json'),
          init(reg) {
            reg.addCommand({
              path: ['check'], description: 'Check',
              execute() {
                console.log(process.pid + ':' + threadId);
              },
            });
          },
        });
      `,
    };
    dir.setContent({ a: fixture, b: fixture });
    const inputs = ['a', 'b'].map(name => ({
      dir: dir.resolve(name),
      bin: 'cli.js',
    }));
    const cache = await collectModulePages(inputs);
    const ids = inputs.map(({ dir: path }) =>
      cache.get(path)?.get('["check"]')?.trim(),
    );
    expect(ids[0]).toMatch(new RegExp(`^${process.pid}:[1-9][0-9]*$`));
    expect(ids[1]).toBe(ids[0]);
  });

  it('loads the default export and leaves variants to the binary', async () => {
    const cliNode = JSON.stringify(require.resolve('@backstage/cli-node'));
    dir.setContent({
      'package.json': JSON.stringify(pkg),
      'index.js': `
        const { createCliModule } = require(${cliNode});
        exports.default = createCliModule({
          packageJson: require('./package.json'),
          init(reg) {
            reg.addCommand({
              path: ['repo', 'check'],
              description: 'Check the repo',
              execute({ info }) {
                console.log('Usage: ' + info.usage);
                process.exit(0);
              },
            });
            reg.addPackageCommand({
              path: ['test'],
              description: 'Test',
              if: ({dir, packageJson}) => require('node:fs').realpathSync(dir) === __dirname && packageJson.name === 'example',
              execute: { loader: async () => ({ default() {
                console.log('Usage: ' + process.argv.slice(2).join(' '));
              } }) },
            });
            for (const condition of [undefined, () => true]) {
              reg.addPackageCommand({
                path: ['lint'], description: 'Lint', if: condition,
                execute() { throw new Error('Must use the binary'); },
              });
            }
          },
        });
      `,
      'cli.js': `console.log('Usage: binary ' + process.argv.slice(2).join(' '));`,
    });
    const input = [{ dir: dir.path, bin: 'cli.js' }];
    const cache = await collectModulePages(input);
    const pages = await exploreCliHelpPages(
      dir.path,
      'cli.js',
      pLimit(2),
      cache.get(dir.path),
    );
    expect(pages.map(page => page.usage)).toEqual([
      'example [flags...]',
      'example package [flags...]',
      'binary package lint --help',
      'package test --help',
      'example repo [flags...]',
      'example repo check',
    ]);

    process.env.BACKSTAGE_CLI_REPORTS_GENERIC = '1';
    expect((await collectModulePages(input)).size).toBe(0);
  });

  it('discovers a composed CLI and reuses only compatible command pages', async () => {
    const cliNode = JSON.stringify(require.resolve('@backstage/cli-node'));
    const transform = JSON.stringify(
      require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
    );
    dir.setContent({
      'cli.js': `
        require(${transform});
        const { createCliModule, runCli } = require(${cliNode});
        const cliModule = createCliModule({
          packageJson: { name: 'tools' },
          init(reg) {
            for (const name of ['check', 'test', 'hidden']) {
              reg.addPackageCommand({
                path: [name], description: name,
                experimental: name === 'hidden',
                execute() { console.log('Usage: binary ' + name); },
              });
            }
            reg.addPackageCommand({
              path: ['lint'], description: 'Lint', if: () => true,
              execute() { console.log('Usage: conditional lint'); },
            });
          },
        });
        runCli({ modules: [cliModule], name: 'example', version: '1' });
      `,
      'package.json': JSON.stringify(pkg),
    });
    const pages = new Map([
      ['["package","check"]', 'Usage: tools package check [paths...]'],
      ['["package","test"]', 'Usage: custom-test'],
      ['["package","lint"]', 'Usage: tools package lint'],
    ]);
    const result = await exploreCliHelpPages(
      dir.path,
      'cli.js',
      pLimit(2),
      undefined,
      new Map([['tools', Promise.resolve(pages)]]),
    );
    expect(result.map(page => page.usage)).toEqual([
      'example [flags...]',
      'example package [flags...]',
      'example package check [paths...]',
      'conditional lint',
      'binary test',
    ]);
    expect(result[1].commands).toEqual(['check', 'help', 'lint', 'test']);
  });

  it('reuses ordinary root help for unrelated or invalid discovery messages', async () => {
    dir.setContent({
      'cli.js': `
        if (!process.send) {
          if (process.argv[2] === '--help') process.exit(1);
          console.log('Usage: generic check');
          return;
        }
        const info = {
          type: 'backstage.cli.discovery', version: 1, name: 'example',
          commands: [{ path: ['check'], children: ['help'] }],
        };
        process.send({ ...info, type: 'other' });
        process.send({ ...info, version: 2 });
        process.send({ ...info, commands: [...info.commands, null] });
        console.log('Usage: example [flags...]');
        console.log('Commands:');
        console.log('  check  Check');
      `,
    });
    await expect(
      exploreCliHelpPages(dir.path, 'cli.js', pLimit(2), undefined, new Map()),
    ).resolves.toEqual([
      expect.objectContaining({ usage: 'example [flags...]' }),
      expect.objectContaining({ usage: 'generic check' }),
    ]);
  });

  it('uses the binary for generic CLIs and unsupported module exports', async () => {
    dir.setContent({
      'package.json': JSON.stringify(pkg),
      'index.js': 'exports.default = {};',
      'cli.js': "console.log('Usage: generic');",
    });
    const cache = await collectModulePages([{ dir: dir.path, bin: 'cli.js' }]);
    expect(cache.size).toBe(0);
    await expect(
      exploreCliHelpPages(dir.path, 'cli.js', pLimit(2), cache.get(dir.path)),
    ).resolves.toEqual([expect.objectContaining({ usage: 'generic' })]);
  });
});
