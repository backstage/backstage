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

import { PackageGraph, type CliCommandContext } from '@backstage/cli-node';
import { cli } from 'cleye';
import pLimit from 'p-limit';
import { analyzeEntry } from './analyzeEntry';
import { findFeatures } from './findFeatures';

export default async function analyzeEagerSize({
  args,
  info,
}: CliCommandContext) {
  const {
    flags: { check, override, concurrency, output },
  } = cli(
    {
      name: info.usage,
      flags: {
        check: {
          type: parseBudget,
          placeholder: '<size>',
          description:
            'Fail if any feature exceeds this gzip budget (e.g. 50k)',
        },
        override: {
          type: [String],
          placeholder: '<package>=<size>',
          description: 'Override the check budget for a package (repeatable)',
        },
        output: {
          type: String,
          default: 'human',
          description: 'Output format: "human" (default) or "json"',
        },
        concurrency: {
          type: Number,
          default: 4,
          description: 'Maximum number of simultaneous compilations',
        },
      },
    },
    undefined,
    args,
  );
  if (output !== 'human' && output !== 'json') {
    throw new Error(
      `Invalid --output value "${output}", expected "human" or "json"`,
    );
  }
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
    throw new Error('--concurrency must be a positive integer');
  }
  const packages = (await PackageGraph.listTargetPackages()).filter(
    ({ packageJson }) => {
      const role = packageJson.backstage?.role;
      return role === 'frontend-plugin' || role === 'frontend-plugin-module';
    },
  );
  const overrides = new Map<string, number>();
  for (const value of override) {
    if (check === undefined) {
      throw new Error('--override requires a global --check budget');
    }
    const match = /^([^=]+)=([^=]+)$/.exec(value);
    if (!match) {
      throw new Error(
        `Invalid --override '${value}', expected <package>=<size>`,
      );
    }
    const [, name, size] = match;
    if (overrides.has(name)) {
      throw new Error(`Duplicate budget override for '${name}'`);
    }
    overrides.set(name, parseBudget(size));
  }
  const entries = findFeatures(packages);
  for (const name of overrides.keys()) {
    if (!entries.some(entry => entry.packageName === name)) {
      throw new Error(`No frontend features found for override '${name}'`);
    }
  }
  const limit = pLimit(concurrency);
  const results = await Promise.all(
    entries.map(({ name, packageName, path }) =>
      limit(async () => {
        const budget = overrides.get(packageName) ?? check;
        try {
          const sizes = await analyzeEntry(path, packageName, budget);
          return { name, packageName, budget, ...sizes };
        } catch (error) {
          return {
            name,
            packageName,
            budget,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }),
    ),
  );

  if (output === 'json') {
    process.stdout.write(`${JSON.stringify({ entries: results }, null, 2)}\n`);
  } else {
    if (!results.length) console.log('No frontend feature entry points found');
    for (const result of results) {
      if (result.error !== undefined) {
        console.error(`${result.name}: ${result.error}`);
        continue;
      }
      const { name, rawBytes, gzipBytes, budget, breakdown } = result;
      console.log(
        `${name}: ${gzipBytes} B gzip (${rawBytes} B)${
          breakdown ? ` — exceeds ${budget} B budget` : ''
        }`,
      );
      if (breakdown) {
        const { featureBytes, dependencies, unattributedBytes } = breakdown;
        const rows: {
          name: string;
          rawBytes: number;
          importPath?: string[];
          importerCount?: number;
        }[] = [
          { name: 'Feature package', rawBytes: featureBytes },
          ...dependencies.slice(0, 5),
        ];
        const others = dependencies.slice(5);
        if (others.length) {
          rows.push({
            name: `Other dependencies (${others.length})`,
            rawBytes: others.reduce((sum, dep) => sum + dep.rawBytes, 0),
          });
        }
        rows.push({ name: 'Unattributed', rawBytes: unattributedBytes });
        for (const row of rows) {
          const size =
            row.rawBytes >= 1000
              ? `${(row.rawBytes / 1000).toFixed(1)} kB`
              : `${row.rawBytes} B`;
          let label = row.name;
          if (row.importPath) {
            const chain = [...row.importPath.slice(0, -1), row.name].join(
              ' → ',
            );
            label = `${chain} (${row.importerCount} importer${
              row.importerCount === 1 ? '' : 's'
            })`;
          }
          console.log(`  ${size.padStart(9)}  ${label}`);
        }
      }
    }
  }
  if (results.some(result => result.error !== undefined || result.breakdown)) {
    process.exitCode = 1;
  }
}

function parseBudget(value: string) {
  const match = /^(\d+)([kmg]?)$/i.exec(value);
  if (!match) {
    throw new Error(
      `Invalid size '${value}', expected whole bytes or a size such as 50k`,
    );
  }
  const multipliers: Record<string, number> = { '': 1, k: 1e3, m: 1e6, g: 1e9 };
  const bytes = Number(match[1]) * multipliers[match[2].toLowerCase()];
  if (!Number.isSafeInteger(bytes)) {
    throw new Error(
      `Size '${value}' exceeds the maximum safe integer byte count`,
    );
  }
  return bytes;
}
