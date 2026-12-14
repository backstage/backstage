#!/usr/bin/env node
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

import fs from 'fs-extra';
import { getPackages } from '@manypkg/get-packages';
import { resolve, join } from 'node:path';
import arrayToTable from 'array-to-table';
import { errorMessage } from './script-utils.ts';

interface BackendFeaturePackageJson {
  backstage?: { role?: string };
  repository?: string | { url?: string; directory?: string };
}

interface BackendFeatureReport {
  package: string;
  role: string;
  migrated?: boolean;
  alpha?: boolean;
  readme: string;
}

async function main(args: string[]) {
  const rootPath = resolve(import.meta.dirname, '..');
  const { packages } = await getPackages(rootPath);

  const backendFeatureReports: BackendFeatureReport[] = [];

  for (const pkg of packages) {
    const pkgJson = pkg.packageJson as typeof pkg.packageJson &
      BackendFeaturePackageJson;
    const pkgRole = pkgJson.backstage?.role;

    if (pkgRole === 'backend-plugin' || pkgRole === 'backend-plugin-module') {
      const repository = pkgJson.repository;
      const repositoryUrl =
        typeof repository === 'string' ? repository : repository?.url;
      const repositoryDirectory =
        typeof repository === 'string' ? undefined : repository?.directory;
      const backendFeatureReport: BackendFeatureReport = {
        package: pkgJson.name,
        role: pkgRole,
        readme: `[README](${repositoryUrl}/blob/master/${repositoryDirectory}/README.md)`,
      };
      const apiReportPath = join(pkg.dir, 'report.api.md');
      if (fs.existsSync(apiReportPath)) {
        const apiReport = (await fs.readFile(apiReportPath)).toString();
        if (
          apiReport.includes(
            "import { BackendFeature } from '@backstage/backend-plugin-api';",
          )
        ) {
          backendFeatureReport.migrated = true;
          backendFeatureReport.alpha = false;
        }
      }

      const apiReportAlphaPath = join(pkg.dir, 'report-alpha.api.md');
      if (fs.existsSync(apiReportAlphaPath)) {
        const apiReportAlpha = (
          await fs.readFile(apiReportAlphaPath)
        ).toString();
        if (
          apiReportAlpha.includes(
            "import { BackendFeature } from '@backstage/backend-plugin-api';",
          )
        ) {
          backendFeatureReport.migrated = true;
          backendFeatureReport.alpha = true;
        }
      }

      backendFeatureReports.push(backendFeatureReport);
    }
  }

  const table = args.includes('--table');

  if (table) {
    console.log(arrayToTable(backendFeatureReports));
  } else {
    console.log(backendFeatureReports);
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
