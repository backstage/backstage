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

import fs from 'fs-extra';
import globby from 'globby';
import sloc from 'sloc';
import codeownersUtils from 'codeowners-utils';
import { resolve as resolvePath } from 'node:path';
import { errorMessage } from './script-utils.ts';

async function loadOwners(
  rootDir: string,
): Promise<(path: string) => string[]> {
  const codeowners = await codeownersUtils.loadOwners(rootDir);

  return function getOwners(path: string): string[] {
    const match = codeownersUtils.matchFile(path, codeowners ?? []);
    const owners = match?.owners ?? [];
    if (
      owners.includes('@backstage/maintainers') &&
      owners.includes('@backstage/reviewers')
    ) {
      return owners.filter(owner => owner !== '@backstage/reviewers');
    }
    return owners;
  };
}

function createLocCounter(rootDir: string) {
  return async (path: string): Promise<number> => {
    const content = await fs.readFile(resolvePath(rootDir, path), 'utf-8');
    const stats = sloc(content, 'ts');
    return stats.source;
  };
}

async function printOwnerDirectories(
  allFiles: string[],
  getOwners: (path: string) => string[],
  getLoc: (path: string) => Promise<number>,
  onlyOwner: string,
) {
  const countByPath = new Map<string, number>();

  let total = 0;
  let totalShare = 0;
  for (const file of allFiles) {
    const owners = getOwners(file);
    const loc = await getLoc(file);

    if (owners.includes(onlyOwner)) {
      const share = loc / owners.length;
      total += loc;
      totalShare += share;

      const path = file.split('/').slice(0, 2).join('/');
      if ((await fs.stat(path)).isDirectory()) {
        countByPath.set(path, (countByPath.get(path) || 0) + share);
      }
    }
  }

  const sortedPaths = Array.from(countByPath)
    .map(([path, loc]) => ({ path, loc: Math.round(loc) }))
    .sort((a, b) => b.loc - a.loc);

  const maxPathLen =
    sortedPaths.length === 0
      ? 0
      : Math.max(...sortedPaths.map(({ path }) => path.length));
  for (const { path, loc } of sortedPaths) {
    console.log(`${path.padEnd(maxPathLen)} ${loc}`);
  }
  console.log();
  console.log('Total share:', Math.round(totalShare));
  console.log('Total lines of code:', total);
}

async function printAllOwners(
  allFiles: string[],
  getOwners: (path: string) => string[],
  getLoc: (path: string) => Promise<number>,
) {
  const countByOwners = new Map<string, number>();

  let total = 0;
  for (const file of allFiles) {
    const owners = getOwners(file);
    const loc = await getLoc(file);

    total += loc;
    const share = loc / owners.length;
    for (const owner of owners) {
      countByOwners.set(owner, (countByOwners.get(owner) || 0) + share);
    }
  }

  const sortedOwners = Array.from(countByOwners)
    .map(([owner, loc]) => ({ owner, loc: Math.round(loc) }))
    .sort((a, b) => b.loc - a.loc);

  const maxOwnerLen =
    sortedOwners.length === 0
      ? 0
      : Math.max(...sortedOwners.map(({ owner }) => owner.length));
  for (const { owner, loc } of sortedOwners) {
    console.log(`${owner.padEnd(maxOwnerLen)} ${loc}`);
  }
  console.log();
  console.log('Total lines of code:', total);
}

async function main(onlyOwner?: string) {
  const rootDir = resolvePath(import.meta.dirname, '..');

  const allFiles = await globby(
    [
      '**/*.{js,jsx,ts,tsx,mjs,cjs}',
      '!**/*.{generated,test}.*',
      '!**/{__fixtures__,fixtures}',
    ],
    {
      cwd: rootDir,
      gitignore: true,
      followSymbolicLinks: false,
    },
  );

  const getOwners = await loadOwners(rootDir);
  const getLoc = createLocCounter(rootDir);

  if (onlyOwner) {
    await printOwnerDirectories(allFiles, getOwners, getLoc, onlyOwner);
  } else {
    await printAllOwners(allFiles, getOwners, getLoc);
  }
}

main(...process.argv.slice(2)).catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
