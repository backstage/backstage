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

import pLimit from 'p-limit';
import { once } from 'node:events';
import { Worker } from 'node:worker_threads';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { collectModulePages } from './moduleHelp';
import { createBinRunner } from '../util';
import { exploreCliHelpPages, parseHelpPage } from './exploreCliHelpPages';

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

it('extracts help pages in the cac format', () => {
  expect(
    parseHelpPage(`vitest/5.1.2

Usage:
  $ vitest [...filters]

Commands:
  run [...filters]      
  [...filters]          

For more info, run any command with the \`--help\` flag:
  $ vitest run --help
  $ vitest --help

Options:
  -w, --watch          Enable watch mode 
  -h, --help           Display this message 
`),
  ).toEqual({
    usage: '$ vitest [...filters]',
    commands: ['[...filters]', 'run [...filters]'],
    options: ['-h, --help', '-w, --watch'],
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
                console.log('Usage: ' + process.pid + ':' + threadId);
              },
            });
          },
        });
      `,
    };
    dir.setContent({
      a: fixture,
      unsupported: {
        'package.json': JSON.stringify(pkg),
        'index.js': 'exports.default = {};',
      },
      b: fixture,
    });
    const inputs = ['a', 'unsupported', 'b'].map(name => ({
      dir: dir.resolve(name),
      bin: 'cli.js',
    }));
    const cache = await collectModulePages(inputs);
    const ids = inputs.map(
      ({ dir: path }) =>
        cache.get(path)?.find(page => page.path[0] === 'check')?.usage,
    );
    expect(ids[0]).toMatch(new RegExp(`^${process.pid}:[1-9][0-9]*$`));
    expect(cache.has(dir.resolve('unsupported'))).toBe(false);
    expect(ids[2]).toBe(ids[0]);
  });

  it('matches binary help for nested commands and package-specific variants', async () => {
    const cliNode = JSON.stringify(require.resolve('@backstage/cli-node'));
    process.env.LANG = 'fr_FR.UTF-8';
    process.env.LC_ALL = 'de_DE.UTF-8';
    const transform = JSON.stringify(
      require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
    );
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
              execute({ info, args }) {
                if (args[0] === 'detail') {
                  console.log('Usage: ' + info.usage + ' detail');
                } else {
                  console.log('Usage: ' + info.usage);
                  const { LANG, LC_ALL } = process.env;
                  const english = LANG.startsWith('en') && LC_ALL.startsWith('en');
                  console.log(english ? 'Commands:' : 'Befehle:');
                  console.log('  detail  Show details');
                }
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
            reg.addPackageCommand({
              path: ['lint'], description: 'Lint',
              execute() { console.log('Usage: fallback'); },
            });
            reg.addPackageCommand({
              path: ['lint'], description: 'Lint',
              if: ({ packageJson }) => packageJson.name === 'example',
              execute({ args }) { console.log('Usage: selected ' + args.join(' ')); },
            });
            reg.addCommand({
              path: ['hidden'], description: 'Hidden', experimental: true,
              execute() { throw new Error('Not listed in help'); },
            });
          },
        });
      `,
      'cli.js': `
        require(${transform});
        require(${cliNode}).runCli({
          modules: [require('.').default],
          name: 'example',
          version: '1.0.0',
        });
      `,
    });
    const input = [{ dir: dir.path, bin: 'cli.js' }];
    const cache = await collectModulePages(input);
    const pages = cache.get(dir.path);
    const run = createBinRunner(dir.path, 'cli.js');
    expect(pages).toEqual(await exploreCliHelpPages(run, pLimit(2)));
    expect(pages?.map(page => page.usage)).toEqual([
      'example [flags...]',
      'example package [flags...]',
      'selected --help',
      'package test --help',
      'example repo [flags...]',
      'example repo check',
      'example repo check detail',
    ]);

    expect(process.env.LANG).toBe('fr_FR.UTF-8');
    expect(process.env.LC_ALL).toBe('de_DE.UTF-8');

    process.env.BACKSTAGE_CLI_REPORTS_GENERIC = '1';
    expect((await collectModulePages(input)).size).toBe(0);
  });
});
