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
import type { CliCommandContext } from '@backstage/cli-node';

export default async ({ args }: CliCommandContext) => {
  // A fixed timezone keeps tests that format dates stable across machines
  process.env.TZ ??= 'UTC';

  // Packages without tests pass, like they do with the Jest test command
  if (!args.some(arg => /pass-?with-?no-?tests/i.test(arg))) {
    args.push('--passWithNoTests');
  }

  const { createCLI } = await import('vitest/node');
  const cli = createCLI();
  cli.parse(['node', 'vitest', ...args], { run: false });
  // Parsing "--help" or "--version" prints the output and matches no command
  if (!cli.matchedCommand) {
    return;
  }
  await cli.runMatchedCommand();

  // The Vitest CLI returns while it keeps watching for file changes, and
  // relies on the process to exit when nothing is left to do. Never
  // resolving keeps the Backstage CLI from exiting the process early.
  await new Promise(() => {});
};
