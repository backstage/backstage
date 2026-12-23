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
import { buildApiReports } from './buildApiReports';

function splitList(values: string[]): string[] {
  return values.flatMap(value => value.split(','));
}

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: {
      ci,
      sqlReports,
      include,
      exclude,
      allowWarnings,
      allowAllWarnings,
      validateReleaseTags,
    },
    _: paths,
    unknownFlags,
  } = cli(
    {
      name: info.usage,
      parameters: ['[paths...]'],
      flags: {
        ci: {
          type: Boolean,
          description: 'Check reports without writing changes',
        },
        sqlReports: {
          type: Boolean,
          description: 'Also generate SQL reports from migration files',
        },
        include: {
          type: [String],
          description: 'Only include packages matching the provided patterns',
        },
        exclude: {
          type: [String],
          description: 'Exclude package matching the provided patterns',
        },
        allowWarnings: {
          type: String,
          alias: 'a',
          description:
            'Allow API warnings in selected packages (comma-separated paths or glob patterns)',
        },
        allowAllWarnings: {
          type: Boolean,
          description: 'Allow API warnings in all packages',
          default: false,
        },
        validateReleaseTags: {
          type: Boolean,
          description:
            'Turn on release tag validation for the public, beta, and alpha APIs',
        },
      },
    },
    undefined,
    args,
  );

  if (unknownFlags.docs) {
    throw new Error(
      'The --docs option has been removed. Use TypeDoc to generate API documentation separately.',
    );
  }
  if (
    unknownFlags.o ||
    unknownFlags['omit-messages'] ||
    unknownFlags.omitMessages
  ) {
    throw new Error(
      'Remove --omit-messages (-o). API Extractor message codes no longer apply. Use --allow-warnings for specific packages.',
    );
  }
  if (unknownFlags.tsc) {
    console.warn(
      'Remove --tsc. Reports now read TypeScript source directly. Run tsc separately for type checking.',
    );
  }

  await buildApiReports(paths, {
    ci,
    sqlReports,
    include: include.length > 0 ? splitList(include) : undefined,
    exclude: exclude.length > 0 ? splitList(exclude) : undefined,
    allowWarnings,
    allowAllWarnings,
    validateReleaseTags,
  });
};
