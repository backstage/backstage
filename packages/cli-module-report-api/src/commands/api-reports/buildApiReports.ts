/*
 * Copyright 2022 The Backstage Authors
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

import { categorizePackageDirs } from './categorizePackageDirs';

import { resolvePackagePaths } from '../../lib/paths';
import { runSqlExtraction } from '../../lib/sql-reports';
import { runCliExtraction } from '../../lib/cli-reports';
import { runApiExtraction } from '../../lib/api-reports';

type Options = {
  ci?: boolean;
  allowWarnings?: string;
  allowAllWarnings?: boolean;
  validateReleaseTags?: boolean;
  sqlReports?: boolean;
  include?: string[];
  exclude?: string[];
};

export async function buildApiReports(paths: string[] = [], opts: Options) {
  const isCiBuild = opts.ci;
  const allowWarnings = parseArrayOption(opts.allowWarnings);
  const allowAllWarnings = opts.allowAllWarnings;

  const isAllPackages = !paths?.length;

  const selectedPackageDirs = await resolvePackagePaths({
    paths,
    include: opts.include,
    exclude: opts.exclude,
  });

  if (isAllPackages && !isCiBuild) {
    console.log('');
    console.log(
      'TIP: You can generate api-reports for select packages by passing package paths:',
    );
    console.log('');
    console.log(
      '       yarn build:api-reports packages/config packages/core-plugin-api plugins/*',
    );
    console.log('');
  }

  const { tsPackageDirs, cliPackageDirs, sqlPackageDirs } =
    await categorizePackageDirs(selectedPackageDirs);

  const reports: Promise<void>[] = [];
  const runSql = sqlPackageDirs.length > 0 && opts.sqlReports;
  if (tsPackageDirs.length > 0) {
    console.log('# Generating package API reports');
    reports.push(
      runApiExtraction({
        packageDirs: tsPackageDirs,
        isLocalBuild: !isCiBuild,
        allowWarnings: allowAllWarnings || allowWarnings,
        validateReleaseTags: opts.validateReleaseTags,
      }),
    );
  }

  if (cliPackageDirs.length > 0) {
    console.log('# Generating package CLI reports');
    reports.push(
      runCliExtraction({
        packageDirs: cliPackageDirs,
        // Leave room for the compiler and PostgreSQL on larger machines.
        maxConcurrency: tsPackageDirs.length || runSql ? 6 : undefined,
        isLocalBuild: !isCiBuild,
      }),
    );
  }

  if (runSql) {
    console.log('# Generating package SQL reports');
    reports.push(
      runSqlExtraction({
        packageDirs: sqlPackageDirs,
        isLocalBuild: !isCiBuild,
      }),
    );
  }
  // Let every generator finish its writes and cleanup before the CLI exits.
  const results = await Promise.allSettled(reports);
  const failures = results.filter(result => result.status === 'rejected');
  if (failures.length === 1) throw failures[0].reason;
  if (failures.length > 1) {
    throw new AggregateError(
      failures.map(failure => failure.reason),
      failures.map(failure => String(failure.reason)).join('\n'),
    );
  }
}

/**
 * Splits the input string on comma, and returns an array of the resulting substrings.
 * for `undefined` or an empty string, returns an empty array.
 *
 * @param value A string to be split on comma.
 * @returns An array of the resulting substrings, or an empty array if the input value is `undefined` or an empty string.
 *
 * @example
 * parseOption('foo,bar,baz')
 * // returns ['foo', 'bar', 'baz']
 *
 * parseOption('')
 * // returns []
 *
 * parseOption()
 * // returns []
 */
function parseArrayOption(value: string | undefined) {
  return value
    ? value
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    : [];
}
