#!/usr/bin/env node
/*
 * Copyright 2021 The Backstage Authors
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

/* eslint-disable @backstage/no-undeclared-imports */

import _ from 'lodash';
import fs from 'fs-extra';
import globby from 'globby';
import { resolve as resolvePath, relative as relativePath } from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { errorMessage } from './script-utils.ts';

const execFile = promisify(execFileCb);

const WORKER_COUNT = 16;

const deprecatedPattern = /@deprecated|DEPRECATION/;

class ReleaseProvider {
  private cache = new Map<string, Promise<string | undefined>>();
  private rootPath: string;

  constructor(rootPath: string) {
    this.rootPath = rootPath;
  }

  async lookup(
    commitSha: string,
    packageDir: string,
  ): Promise<string | undefined> {
    const key = commitSha + packageDir;

    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    const pkgJsonPath = relativePath(
      this.rootPath,
      resolvePath(this.rootPath, packageDir, 'package.json'),
    );
    const releasePromise = Promise.resolve().then(
      async (): Promise<string | undefined> => {
        // Find all tags that contain the commit
        const { stdout: tagOutput } = await execFile(
          'git',
          ['tag', '--contains', commitSha],
          { shell: true },
        );

        // Filter out just the releases
        const releases = tagOutput.split('\n').filter(l => l.startsWith('v'));

        // Then find the earliest release that affected our package
        for (const release of releases) {
          let oldVersion: string | undefined;
          let newVersion: string | undefined;

          try {
            const { stdout: content } = await execFile(
              'git',
              ['show', `${release}^:${pkgJsonPath}`],
              { shell: true },
            );
            oldVersion = (JSON.parse(content) as { version?: string }).version;
          } catch {
            /* */
          }
          try {
            const { stdout: content } = await execFile(
              'git',
              ['show', `${release}:${pkgJsonPath}`],
              { shell: true },
            );
            newVersion = (JSON.parse(content) as { version?: string }).version;
          } catch {
            /* */
          }

          if (oldVersion !== newVersion) {
            return release;
          }
        }
        return undefined;
      },
    );

    this.cache.set(key, releasePromise);
    return releasePromise;
  }
}

async function main() {
  let packageDirQueue = process.argv.slice(2);

  const rootPath = resolvePath(import.meta.dirname, '..');

  if (packageDirQueue.length === 0) {
    packageDirQueue = await Promise.all([
      fs.readdir(resolvePath(rootPath, 'packages')),
      fs.readdir(resolvePath(rootPath, 'plugins')),
    ]).then(([packages, plugins]) => [
      ...packages.map(dir => `packages/${dir}`),
      ...plugins.map(dir => `plugins/${dir}`),
    ]);
  }

  const fileQueue: Array<{ packageDir: string; file: string }> = [];
  const deprecationQueue: Array<{
    packageDir: string;
    file: string;
    lineNumber: number;
    lineContent: string;
  }> = [];
  const releaseProvider = new ReleaseProvider(rootPath);
  const deprecations: Deprecation[] = [];

  await Promise.all(
    Array(WORKER_COUNT)
      .fill(undefined)
      .map(async () => {
        // Find all files we want to scan
        while (packageDirQueue.length) {
          const packageDir = packageDirQueue.pop();
          if (!packageDir) {
            break;
          }
          const srcDir = resolvePath(rootPath, packageDir, 'src');

          if (await fs.pathExists(srcDir)) {
            const files = await globby(['**/*.{js,jsx,ts,tsx,mjs,cjs}'], {
              cwd: srcDir,
            });
            fileQueue.push(
              ...files.map(file => ({
                packageDir,
                file: resolvePath(srcDir, file),
              })),
            );
          }
        }

        // Parse files and search for deprecations
        while (fileQueue.length) {
          const next = fileQueue.pop();
          if (!next) {
            break;
          }
          const { packageDir, file } = next;
          const content = await fs.readFile(file, 'utf8');
          if (!deprecatedPattern.test(content)) {
            continue;
          }

          const lines = content.split('\n');
          for (const [index, line] of lines.entries()) {
            if (deprecatedPattern.test(line)) {
              deprecationQueue.push({
                packageDir,
                file,
                lineNumber: index + 1,
                lineContent: line,
              });
            }
          }
        }

        // Lookup git information for each deprecation
        while (deprecationQueue.length) {
          const deprecation = deprecationQueue.pop();
          if (!deprecation) {
            break;
          }

          const { file, packageDir, lineNumber: n, lineContent } = deprecation;
          const { stdout: blameOutput } = await execFile(
            'git',
            ['blame', '--porcelain', `-L ${n},${n}`, file],
            { shell: true },
          );

          const blameInfo = Object.fromEntries(
            blameOutput
              .split('\n')
              .slice(1, -2)
              .map(line => {
                const [key] = line.split(' ', 1);
                return [key, line.slice(key.length + 1)];
              }),
          );
          const [commit] = blameOutput.split(' ', 1);
          const author = blameInfo.author ?? '';
          const authorTime = Number(blameInfo['author-time'] ?? 0);

          const release = await releaseProvider.lookup(commit, packageDir);

          deprecations.push({
            file: relativePath(rootPath, file),
            release,
            commit,
            author,
            authorTime: new Date(authorTime * 1000),
            lineContent,
            lineNumber: n,
          });
        }
      }),
  );

  const maxAuthor =
    deprecations.length === 0
      ? 0
      : Math.max(...deprecations.map(d => d.author.length)) + 1;

  // Group and sort by release
  const sortedByRelease = _.sortBy(
    Object.entries(_.groupBy(deprecations, 'release')),
    ([release]) => release,
  );

  for (const [release, ds] of sortedByRelease) {
    console.log(`\n### ${release === 'undefined' ? 'Not released' : release}`);
    for (const d of _.sortBy(ds, 'authorTime', 'file', 'lineNumber')) {
      console.log(
        [
          d.commit.slice(0, 8),
          d.authorTime.toLocaleDateString().padEnd('00/00/0000'.length + 1),
          d.author.padEnd(maxAuthor + 1),
          `${d.file}:${d.lineNumber}`,
        ].join(' '),
      );
    }
  }
}

interface Deprecation {
  file: string;
  release: string | undefined;
  commit: string;
  author: string;
  authorTime: Date;
  lineContent: string;
  lineNumber: number;
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
