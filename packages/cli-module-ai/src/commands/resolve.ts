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

import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';
import { resolveTargetAgents } from '../lib/detectAgent';
import { escapeJson } from '../lib/escape';
import { formatSelectionHuman } from '../lib/format';
import { resolveSelection } from '../lib/resolveContext';

export default async ({ args, info }: CliCommandContext) => {
  const { flags } = cli(
    {
      name: info.usage,
      flags: {
        entity: {
          type: String,
          description:
            'Component to resolve against (skips the catalog-info.yaml lookup)',
        },
        agent: {
          type: [String] as const,
          description: 'Target agent, repeatable (default: detected)',
          default: [] as string[],
        },
        output: {
          type: String,
          description: 'Output format: human (default), json',
        },
        instance: {
          type: String,
          description: 'Name of the instance to use',
        },
        'allow-file-sources': {
          type: Boolean,
          description:
            'Allow skills whose source location is a local directory (file:)',
        },
      },
    },
    undefined,
    args,
  );

  if (flags.output && flags.output !== 'human' && flags.output !== 'json') {
    throw new Error(
      `Unknown --output "${flags.output}", expected "human" or "json"`,
    );
  }
  const agents = resolveTargetAgents(flags.agent);
  const result = await resolveSelection({
    entity: flags.entity,
    instance: flags.instance,
    agents,
    allowFileSources: Boolean(flags['allow-file-sources']),
  });

  if (flags.output === 'json') {
    process.stdout.write(`${escapeJson(JSON.stringify(result, null, 2))}\n`);
  } else {
    process.stdout.write(formatSelectionHuman(result));
  }
};
