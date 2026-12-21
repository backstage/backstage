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

import { PackageGraph } from '@backstage/cli-node';
import { targetPaths } from '@backstage/cli-common';
import { minimatch } from 'minimatch';
import { readFile, readdir, writeFile, unlink } from 'node:fs/promises';
import { formatReportDiff } from '../logReportDiff';
import { relative, resolve } from 'node:path';
import pLimit from 'p-limit';
import { API } from 'typescript/async';
import { createDeclarations } from './declarations';
import { generateTypeScriptReport } from './generateTypeScriptReport';

interface ApiExtractionOptions {
  packageDirs: string[];
  isLocalBuild: boolean;
  allowWarnings: boolean | string[];
  validateReleaseTags?: boolean;
}

export async function runApiExtraction({
  packageDirs,
  isLocalBuild,
  allowWarnings,
  validateReleaseTags,
}: ApiExtractionOptions) {
  const root = targetPaths.installationRootDir;
  const paths = new Set(packageDirs.map(dir => resolve(root, dir)));
  const allPackages = await PackageGraph.listTargetPackages();
  const limit = pLimit(8);
  const changes: Array<() => Promise<void>> = [];
  const failures: string[] = [];
  const messages: string[] = [];

  async function collect(
    dir: string,
    reports: Array<{ file: string; text: string; warnings: string[] }>,
  ) {
    const packageDir = relative(root, dir);
    const allowed = Array.isArray(allowWarnings)
      ? allowWarnings.some(pattern => minimatch(packageDir, pattern))
      : allowWarnings;
    const stale = new Set(
      (await readdir(dir, { withFileTypes: true }))
        .filter(
          file =>
            file.isFile() && /^report(-[\w-]+)?\.api\.md$/.test(file.name),
        )
        .map(file => file.name),
    );
    for (const { file, text, warnings } of reports) {
      const dest = resolve(dir, file);
      const path = relative(root, dest);
      const old = stale.delete(file) ? await readFile(dest, 'utf8') : undefined;
      if (text !== old) {
        if (isLocalBuild) {
          changes.push(() =>
            writeFile(dest, text, { flag: old === undefined ? 'wx' : 'w' }),
          );
        } else {
          failures.push(formatReportDiff(path, old, text));
        }
      }
      if (warnings.length) {
        const message = `API warnings in ${path} (${warnings.length})`;
        if (allowed) {
          messages.push(message);
        } else {
          failures.push([message, ...warnings].join('\n'));
        }
      }
    }
    for (const file of stale) {
      if (isLocalBuild) {
        changes.push(() => unlink(resolve(dir, file)));
      } else {
        failures.push(`Stale report: ${relative(root, resolve(dir, file))}`);
      }
    }
  }

  const workspace = allPackages.flatMap(({ dir, packageJson: pkg }) => {
    const role = pkg.backstage?.role;
    if (
      !role ||
      pkg.backstage?.inline ||
      ['cli', 'frontend', 'backend'].includes(role)
    ) {
      return [];
    }
    const exports =
      pkg.exports && typeof pkg.exports === 'object'
        ? pkg.exports
        : { '.': pkg.types ?? pkg.main ?? 'src/index.ts' };
    const entries = Object.entries(exports).flatMap(([key, value]) => {
      if (typeof value !== 'string') {
        throw new Error(`Unsupported export ${key} in ${pkg.name}`);
      }
      if (!/\.[cm]?tsx?$/.test(value)) {
        return [];
      }
      const name = key === '.' ? 'index' : key.slice(2);
      if (key !== '.' && (!/^\.\/[\w-]+$/.test(key) || name === 'index')) {
        throw new Error(`Unsupported entry point ${key}`);
      }
      return [
        {
          name,
          source: resolve(dir, value),
          file: name === 'index' ? 'report.api.md' : `report-${name}.api.md`,
        },
      ];
    });
    return entries.length ? [{ dir, packageName: pkg.name, entries }] : [];
  });
  const packages = workspace.filter(p => paths.has(p.dir));
  if (!packages.length) {
    return;
  }
  const api = new API();
  try {
    const { snapshot, declaration, outDir, origins } = await createDeclarations(
      api,
      root,
      workspace,
      packages,
    );
    try {
      const [program] = snapshot.operation.createdPrograms;

      const results = await Promise.allSettled(
        packages.map(({ dir, packageName, entries }) =>
          limit(async () => {
            const reports = [];
            for (const { name, file, source } of entries) {
              const report = await generateTypeScriptReport(
                program,
                declaration(source),
                outDir,
                packageName,
                name,
                origins,
                validateReleaseTags,
              );
              reports.push({ file, ...report });
            }
            await collect(dir, reports);
          }),
        ),
      );
      for (const [index, result] of results.entries()) {
        if (result.status === 'rejected') {
          failures.push(`${packages[index].packageName}: ${result.reason}`);
        }
      }
    } finally {
      await snapshot.dispose();
    }
  } finally {
    await api.close();
  }

  for (const message of messages.sort()) {
    console.warn(message);
  }
  if (failures.length) {
    throw new Error(failures.sort().join('\n'));
  }
  await Promise.all(changes.map(change => limit(change)));
}
