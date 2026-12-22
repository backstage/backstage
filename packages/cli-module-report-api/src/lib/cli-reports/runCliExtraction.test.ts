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

  async function explore(messages: unknown[]) {
    const payload = JSON.stringify(messages);
    dir.setContent({
      'cli.js': `
        if (process.send && process.env.BACKSTAGE_CLI_HELP_IPC === '1') {
          for (const message of ${payload}) process.send(message);
          console.log('Usage: stdout');
        } else {
          console.log('Usage: generic ' + process.argv.slice(2).join(' '));
        }
      `,
    });
    const pages = await exploreCliHelpPages(
      dir.path,
      dir.resolve('cli.js'),
      pLimit(2),
    );
    return pages.map(page => page.usage);
  }

  const header = { type: 'backstage.cli.help', version: 1 };
  const root = {
    ...header,
    kind: 'page',
    path: [],
    help: 'Usage: example\nCommands:\n  check  Check\n  test  Test\n',
  };
  const done = { ...header, kind: 'done' };

  it('uses root stdout when the CLI does not implement the protocol', async () => {
    await expect(explore([])).resolves.toEqual(['stdout']);
  });

  it('ignores unrelated output and fills missing pages using --help', async () => {
    await expect(
      explore([
        { type: 'other' },
        root,
        { ...root, path: ['check'], help: 'Usage: \x1b[1mcheck\x1b[0m' },
        done,
      ]),
    ).resolves.toEqual(['example', 'check', 'generic test --help']);
  });

  it.each([
    { reason: 'incomplete', messages: [root] },
    {
      reason: 'unsupported completion',
      messages: [root, { ...done, version: 2 }],
    },
    { reason: 'unsupported', messages: [{ ...root, version: 2 }, done] },
    { reason: 'malformed', messages: [root, { ...root, path: [42] }, done] },
  ])('retries ordinary help for an $reason batch', async ({ messages }) => {
    await expect(explore(messages)).resolves.toEqual(['generic --help']);
  });
});
