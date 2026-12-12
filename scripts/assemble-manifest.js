#!/usr/bin/env node
/* eslint-disable @backstage/no-undeclared-imports */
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

const semver = require('semver');
const fs = require('fs-extra');
// NOTE: this file is downloaded onto release tags by the release-manifest
// workflow (.github/workflows/sync_release-manifest.yml), where it may run
// against an older @manypkg/get-packages (v1). Keep it self-contained and
// do not require sibling files; make it tolerant of the v1 API.
const { getPackages } = require('@manypkg/get-packages');
const path = require('node:path');

/** Find the nearest ancestor of dir whose package.json declares workspaces. */
function findAncestorWithWorkspaces(dir) {
  let current = path.dirname(path.resolve(dir));
  for (;;) {
    try {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(current, 'package.json'), 'utf8'),
      );
      if (packageJson && packageJson.workspaces) {
        return current;
      }
    } catch {
      // No (readable) package.json at this level, keep walking up
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

/** Fails clearly when the monorepo tool cannot be detected because of a missing lockfile. */
async function getPackagesChecked(dir) {
  const repo = await getPackages(dir);
  // v3 exposes tool as an object with a type; be tolerant of the v1 string form
  const toolType = typeof repo.tool === 'string' ? repo.tool : repo.tool?.type;
  if (toolType === 'root') {
    const workspacesNote =
      'but no lockfile next to it, so the monorepo tool cannot be detected. ' +
      'Make sure the lockfile (for example yarn.lock, package-lock.json or ' +
      'pnpm-workspace.yaml) is copied along with the workspace.';
    const workspaces = (repo.rootPackage ?? repo.root)?.packageJson?.workspaces;
    if (workspaces) {
      throw new Error(
        `Detected a package.json with "workspaces" in ${repo.rootDir}, ${workspacesNote}`,
      );
    }
    const ancestor = findAncestorWithWorkspaces(repo.rootDir);
    if (ancestor) {
      throw new Error(
        `Detected a package.json with "workspaces" in ${ancestor}, ${workspacesNote}`,
      );
    }
  }
  return repo;
}

async function main() {
  const [script, version] = process.argv.slice(1);
  if (!version) {
    throw new Error(`Argument must be ${script} <version>`);
  }
  if (!semver.valid(version)) {
    throw new Error(`version '${version}' must be a valid semver`);
  }

  const manifestDir = path.resolve('versions', 'v1', 'releases', version);
  if (await fs.pathExists(manifestDir)) {
    throw new Error(
      `Release manifest path for version ${version} already exists`,
    );
  }

  console.log(`Assembling packages for backstage release ${version}`);
  const { packages } = await getPackagesChecked(path.resolve('.'));
  const { engines: requirements } = await fs.readJSON(
    path.resolve('package.json'),
  );

  const versions = packages
    .filter(
      p =>
        (p.packageJson.name.startsWith('@backstage/') ||
          p.packageJson.name.startsWith('@techdocs/')) &&
        p.packageJson.private !== true,
    )
    .map(p => {
      return { name: p.packageJson.name, version: p.packageJson.version };
    });
  await fs.ensureDir(manifestDir);
  await fs.writeJSON(
    path.resolve(manifestDir, 'manifest.json'),
    { releaseVersion: version, requirements, packages: versions },
    { spaces: 2 },
  );
  const tag = version.includes('next') ? 'next' : 'main';
  const tagPath = path.resolve('versions', 'v1', 'tags', tag);

  // Check if there's an existing version for the tag, and that it's not newer than the one we're adding
  if (await fs.pathExists(tagPath)) {
    const currentTag = await fs.readJSON(
      path.resolve(tagPath, 'manifest.json'),
    );
    if (semver.gt(currentTag.releaseVersion, version)) {
      console.log(
        `Skipping update of ${tagPath} since current current ${tag} version is ${currentTag.releaseVersion}`,
      );
      return;
    }
  }

  // Switch the tag to our new version
  await fs.remove(tagPath);
  await fs.ensureSymlink(path.join('..', 'releases', version), tagPath);
}

main().catch(error => {
  console.error(error.stack);
  process.exit(1);
});
