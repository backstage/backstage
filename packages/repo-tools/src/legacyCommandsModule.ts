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

import { CliCommand, createCliModule } from '@backstage/cli-node';
import { Command } from 'commander';
import { registerCommands } from './commands';
import { exitWithError } from './lib/errors';
import packageJson from '../package.json';

/**
 * The commands that are still implemented with commander in this package.
 * Each command is removed from this list once it moves to a CLI module.
 */
export const LEGACY_COMMANDS: Array<Omit<CliCommand, 'execute'>> = [
  {
    path: ['api-reports'],
    description: 'Generate an API report for selected packages',
  },
  {
    path: ['type-deps'],
    description: 'Find inconsistencies in types of all packages and plugins',
  },
  {
    path: ['peer-deps'],
    description:
      'Ensure your packages are using the correct peer dependency format.',
  },
  {
    path: ['generate-catalog-info'],
    description: 'Create or fix info yaml files for all backstage packages',
  },
  {
    path: ['generate-patch'],
    description:
      'Generate a patch for the selected package in the target repository',
  },
  {
    path: ['knip-reports'],
    description: 'Generate a knip report for selected packages',
  },
  {
    path: ['package-docs'],
    description: 'EXPERIMENTAL: Generate package documentation',
    experimental: true,
  },
  {
    path: ['package', 'schema', 'openapi', 'generate'],
    description:
      'Command to generate a client and/or a server stub from an OpenAPI spec.',
  },
  {
    path: ['package', 'schema', 'openapi', 'validate'],
    description:
      'Validate that the OpenAPI spec is a valid OpenAPI 3.x document.',
  },
  {
    path: ['package', 'schema', 'openapi', 'fuzz'],
    description:
      'Fuzz an OpenAPI schema by generating random data and sending it to the server.',
  },
  {
    path: ['package', 'schema', 'openapi', 'diff'],
    description: 'Diff the OpenAPI spec of a package against a specific ref.',
  },
  {
    path: ['repo', 'schema', 'openapi', 'validate'],
    description:
      'Validate that all OpenAPI schemas are valid and set up correctly.',
  },
  {
    path: ['repo', 'schema', 'openapi', 'verify'],
    description: 'Deprecated: use validate instead.',
    deprecated: true,
  },
  {
    path: ['repo', 'schema', 'openapi', 'lint'],
    description: 'Lint OpenAPI schemas.',
  },
  {
    path: ['repo', 'schema', 'openapi', 'fuzz'],
    description: 'Fuzz all packages',
  },
  {
    path: ['repo', 'schema', 'openapi', 'diff'],
    description:
      'Diff all OpenAPI specs in the repository against a specific ref.',
  },
  {
    path: ['lint', 'legacy-backend-exports'],
    description:
      'Lint backend plugin packages for legacy exports and make sure it conforms to the new export pattern',
  },
];

function handleUnhandledRejection(rejection: unknown) {
  if (rejection instanceof Error) {
    exitWithError(rejection);
  } else {
    exitWithError(new Error(`Unknown rejection: '${rejection}'`));
  }
}

/**
 * Runs a legacy command with commander, where `argv` is the full command path
 * followed by the arguments of the command.
 */
export async function runLegacy(argv: string[]): Promise<void> {
  // Runs before the handler of runCli, so that rejections in legacy commands
  // are reported in the same way as before.
  if (
    !process.listeners('unhandledRejection').includes(handleUnhandledRejection)
  ) {
    process.prependListener('unhandledRejection', handleUnhandledRejection);
  }

  const program = new Command();
  program.name('backstage-repo-tools');
  registerCommands(program);
  await program.parseAsync(argv, { from: 'user' });
}

export const legacyCommandsModule = createCliModule({
  packageJson,
  init: async reg => {
    for (const command of LEGACY_COMMANDS) {
      reg.addCommand({
        ...command,
        execute: async ({ args }) => runLegacy([...command.path, ...args]),
      });
    }
  },
});
