/*
 * Copyright 2024 The Backstage Authors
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

import fs, { readJson } from 'fs-extra';
import { relative as relativePath } from 'node:path';
import { targetPaths } from '@backstage/cli-common';
import { diff as justDiff } from 'just-diff';
import { SchemaInfo } from './types';
import { resolveEmbeddedPostgres } from './resolveEmbeddedPostgres';
import { getPgSchemaInfo } from './getPgSchemaInfo';
import { generateSqlReport } from './generateSqlReport';
import createKnex, { type Knex } from 'knex';
import { startEmbeddedPostgres } from '@internal/embedded-postgres';
import { randomUUID } from 'node:crypto';
import { getPortPromise } from 'portfinder';
import pLimit from 'p-limit';
import {
  FormattedReport,
  formatReports,
  restoreReport,
} from '../formatReports';
import { logApiReportInstructions } from '../logApiReportInstructions';
import { logReportDiff } from '../logReportDiff';

interface SqlExtractionOptions {
  packageDirs: string[];
  isLocalBuild: boolean;
}

/** A generated SQL report, before it has been formatted. */
interface SqlReport {
  packageDir: string;
  reportPath: string;
  content: string;
}

interface Target {
  packageDir: string;
  migrationTarget: string;
  pkgName: string;
}

async function extractReports(targets: Target[]): Promise<SqlReport[]> {
  const { modulePath, version } = await resolveEmbeddedPostgres();
  console.log(`Using embedded-postgres@${version} for SQL reports`);
  const connection = {
    host: '127.0.0.1',
    user: 'postgres',
    password: randomUUID(),
    port: await getPortPromise({ host: '127.0.0.1' }),
  };
  const server = await startEmbeddedPostgres({
    modulePath,
    connection: {
      ...connection,
      flags: {
        initdb: ['--no-sync'],
        postgres: [
          '-F',
          '-h',
          connection.host,
          '-c',
          'jit=off',
          '-c',
          'synchronous_commit=off',
        ],
      },
    },
  });
  const admin = createKnex({
    client: 'pg',
    connection: { ...connection, database: 'postgres' },
  });
  const limit = pLimit(6);
  try {
    // Wait for every migration to finish before shutting down the shared server.
    const results = await Promise.allSettled(
      targets.map(({ packageDir, migrationTarget, pkgName }, index) =>
        limit(async () => {
          const database = `extractor_${index}`;
          await admin.raw('CREATE DATABASE ??', [database]);
          const knex = createKnex({
            client: 'pg',
            connection: { ...connection, database },
            searchPath: ['public'],
            pool: { min: 0, max: 3 },
          });
          try {
            return await runSingleSqlExtraction(
              packageDir,
              migrationTarget,
              pkgName,
              knex,
            );
          } finally {
            await knex.destroy();
          }
        }),
      ),
    );
    return results.map(result => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
  } finally {
    try {
      await admin.destroy();
    } finally {
      await server.close();
    }
  }
}

export async function runSqlExtraction(options: SqlExtractionOptions) {
  const targets: Target[] = [];
  for (const packageDir of options.packageDirs) {
    const migrationDir = targetPaths.resolveInstallationRoot(
      packageDir,
      'migrations',
    );
    if (!(await fs.pathExists(migrationDir))) {
      console.log(`No SQL migrations found in ${packageDir}`);
      continue;
    }

    const { name: pkgName } = await readJson(
      targetPaths.resolveInstallationRoot(packageDir, 'package.json'),
    );

    const migrationFiles = await fs.readdir(migrationDir, {
      withFileTypes: true,
    });

    const migrationTargets = migrationFiles
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name);
    if (migrationFiles.some(entry => entry.isFile())) {
      migrationTargets.push('.');
    }

    for (const migrationTarget of migrationTargets) {
      targets.push({ packageDir, migrationTarget, pkgName });
    }
  }
  if (!targets.length) return;
  const reports = await extractReports(targets);
  await updateSqlReports(reports, options);
}

/**
 * Formats all generated reports in one batch, and then either updates the
 * committed reports, or fails if any of them are out of date.
 */
async function updateSqlReports(
  reports: SqlReport[],
  options: SqlExtractionOptions,
) {
  const formattedReports = await formatReports(
    reports.map(report => ({
      path: report.reportPath,
      content: report.content,
    })),
  );

  if (!options.isLocalBuild) {
    // CI builds never change the committed reports
    await Promise.all(formattedReports.map(report => restoreReport(report)));
  }

  const outdatedReports = new Array<FormattedReport>();

  for (const [index, { packageDir }] of reports.entries()) {
    const report = formattedReports[index];
    if (report.existing === report.formatted) {
      continue;
    }
    if (options.isLocalBuild) {
      console.warn(`SQL report changed for ${packageDir}`);
    } else {
      outdatedReports.push(report);
    }
  }

  if (outdatedReports.length > 0) {
    logApiReportInstructions();
    for (const { path, existing, formatted } of outdatedReports) {
      logReportDiff(
        relativePath(targetPaths.installationRootDir, path),
        existing,
        formatted,
      );
    }
    logApiReportInstructions();

    throw new Error(
      `Report ${outdatedReports
        .map(({ path }) => path)
        .join(', ')} is out of date`,
    );
  }
}

async function runSingleSqlExtraction(
  targetDir: string,
  migrationTarget: string,
  pkgName: string,
  knex: Knex,
): Promise<SqlReport> {
  const migrationDir = targetPaths.resolveInstallationRoot(
    targetDir,
    'migrations',
    migrationTarget,
  );

  const reportName =
    migrationTarget === '.' ? pkgName : `${pkgName}/${migrationTarget}`;

  console.log(`Generating SQL report for ${reportName}`);

  const migrationsListResult = await knex.migrate.list({
    directory: migrationDir,
  });
  const migrations: string[] = migrationsListResult[1].map(
    (m: { file: string }) => m.file,
  );

  const schemaInfoBeforeMigration = new Map<string, SchemaInfo>();

  for (const migration of migrations) {
    const schemaInfo = await getPgSchemaInfo(knex);
    schemaInfoBeforeMigration.set(migration, schemaInfo);

    await knex.migrate.up({
      directory: migrationDir,
      name: migration,
    });
  }

  const schemaInfo = await getPgSchemaInfo(knex);

  let failedDownMigration: string | undefined = undefined;
  for (const migration of migrations.toReversed()) {
    await knex.migrate.down({
      directory: migrationDir,
      name: migration,
    });
    const after = await getPgSchemaInfo(knex);
    const before = schemaInfoBeforeMigration.get(migration);
    if (!before) {
      throw new Error(`No previous result for migration ${migration}`);
    }

    const diff = justDiff(before, after);
    if (diff.length !== 0) {
      console.log(
        `Migration ${migration} is not reversible: ${JSON.stringify(
          diff,
          null,
          2,
        )}`,
      );
      failedDownMigration = migration;
      break;
    }
  }
  const reportPath = targetPaths.resolveInstallationRoot(
    targetDir,
    `report${migrationTarget === '.' ? '' : `-${migrationTarget}`}.sql.md`,
  );
  return {
    packageDir: targetDir,
    reportPath,
    content: generateSqlReport({
      reportName,
      failedDownMigration,
      schemaInfo,
    }),
  };
}
