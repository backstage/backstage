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

import {
  basename,
  resolve as resolvePath,
  relative as relativePath,
} from 'node:path';
import os from 'node:os';
import fs from 'fs-extra';
import pLimit from 'p-limit';
import { collectModulePages } from './moduleHelp';
import { createBinRunner } from '../util';
import { exploreCliHelpPages } from './exploreCliHelpPages';
import { CliModel } from './types';
import { targetPaths } from '@backstage/cli-common';
import { generateCliReport } from './generateCliReport';
import { logApiReportInstructions } from '../logApiReportInstructions';
import { logReportDiff } from '../logReportDiff';

interface CliExtractionOptions {
  packageDirs: string[];
  isLocalBuild: boolean;
  maxConcurrency?: number;
}

export async function runCliExtraction({
  packageDirs,
  isLocalBuild,
  maxConcurrency = Infinity,
}: CliExtractionOptions) {
  // Share a single concurrency limiter across all packages so that we run
  // multiple help-page invocations in parallel without exhausting resources.
  const limit = pLimit(Math.min(os.availableParallelism(), maxConcurrency));

  const packages = await Promise.all(
    packageDirs.map(async packageDir => {
      console.log(`## Processing ${packageDir}`);
      const fullDir = targetPaths.resolveInstallationRoot(packageDir);
      const pkgJson = await fs.readJson(resolvePath(fullDir, 'package.json'));

      return { packageDir, fullDir, pkgJson };
    }),
  );
  const modulePages = collectModulePages(
    packages.flatMap(({ fullDir, pkgJson }) =>
      pkgJson.backstage?.role === 'cli-module' &&
      typeof pkgJson.bin === 'string'
        ? [{ dir: fullDir, bin: pkgJson.bin }]
        : [],
    ),
  );

  await Promise.all(
    packages.map(async ({ packageDir, fullDir, pkgJson }) => {
      if (!pkgJson.bin) {
        if (pkgJson.backstage?.role === 'cli') {
          throw new Error(
            `CLI package ${pkgJson.name} is missing a "bin" field in its package.json`,
          );
        }
        return;
      }

      const models = new Array<CliModel>();
      if (typeof pkgJson.bin === 'string') {
        const pages =
          pkgJson.backstage?.role === 'cli-module'
            ? (await modulePages).get(fullDir)
            : undefined;
        const run = createBinRunner(fullDir, pkgJson.bin);
        const helpPages = pages ?? (await exploreCliHelpPages(run, limit));
        models.push({ name: basename(pkgJson.bin), helpPages });
      } else {
        for (const [name, path] of Object.entries<string>(pkgJson.bin)) {
          const run = createBinRunner(fullDir, path);
          const helpPages = await exploreCliHelpPages(run, limit);
          models.push({ name, helpPages });
        }
      }

      for (const model of models) {
        const report = generateCliReport({ packageName: pkgJson.name, model });

        const reportPath = resolvePath(
          fullDir,
          `cli-report.${models.length === 1 ? '' : `${model.name}.`}md`,
        );
        const existingReport = await fs
          .readFile(reportPath, 'utf8')
          .catch(error => {
            if (error.code === 'ENOENT') {
              return undefined;
            }
            throw error;
          });

        if (existingReport !== report) {
          if (isLocalBuild) {
            console.warn(`CLI report changed for ${packageDir}`);
            await fs.writeFile(reportPath, report);
          } else {
            logApiReportInstructions();

            logReportDiff(
              relativePath(targetPaths.installationRootDir, reportPath),
              existingReport,
              report,
            );

            logApiReportInstructions();
            throw new Error(`CLI report changed for ${packageDir}`);
          }
        }
      }
    }),
  );
}
