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

import fs from 'fs-extra';
import semver from 'semver';
import { getPackages, type Packages } from '@manypkg/get-packages';
import path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import parseChangeset from '@changesets/parse';

// This script is copied into repositories by prepare-release.test.ts, so it
// must not import any other files from the repository.
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

const execFile = promisify(execFileCb);
const scriptDir = import.meta.dirname;

// All of these are considered to be main-line release branches
const MAIN_BRANCHES = ['master', 'origin/master', 'changeset-release/master'];

// This prefix is used for patch branches, followed by the release version
// For example, `patch/v1.2.0`
const PATCH_BRANCH_PREFIX = 'patch/v';

const DEPENDENCY_TYPES = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
] as const;

/**
 * Finds the current stable release version of the repo, looking at
 * the current commit and backwards, finding the first commit were a
 * stable version is present.
 */
async function findCurrentReleaseVersion(repo: Packages): Promise<string> {
  const rootPkgPath = path.resolve(repo.root.dir, 'package.json');
  const pkg = (await fs.readJson(rootPkgPath)) as { version?: string };
  if (!pkg.version) {
    throw new Error(`No version found in ${rootPkgPath}`);
  }

  if (!semver.prerelease(pkg.version)) {
    return pkg.version;
  }

  const { stdout: revListStr } = await execFile('git', [
    'rev-list',
    'HEAD',
    '--',
    'package.json',
  ]);
  const revList = revListStr.trim().split(/\r?\n/);

  for (const rev of revList) {
    const { stdout: pkgJsonStr } = await execFile('git', [
      'show',
      `${rev}:package.json`,
    ]);
    if (pkgJsonStr) {
      const pkgJson = JSON.parse(pkgJsonStr) as { version?: string };
      if (pkgJson.version && !semver.prerelease(pkgJson.version)) {
        return pkgJson.version;
      }
    }
  }

  throw new Error('No stable release found');
}

/**
 * Fetches all patch branches and returns the release version that each of them
 * patches, along with the ref that points to the tip of the branch.
 */
interface PatchBranch {
  release: string;
  ref: string;
}

async function findPatchBranches(repo: Packages): Promise<PatchBranch[]> {
  const remotePrefix = `refs/remotes/origin/${PATCH_BRANCH_PREFIX}`;
  await execFile(
    'git',
    [
      'fetch',
      '--prune',
      'origin',
      `+refs/heads/${PATCH_BRANCH_PREFIX}*:${remotePrefix}*`,
    ],
    { cwd: repo.root.dir },
  );
  const { stdout } = await execFile(
    'git',
    ['for-each-ref', '--format=%(refname)', `${remotePrefix}*`],
    { cwd: repo.root.dir },
  );

  const branches: PatchBranch[] = [];
  for (const ref of stdout.split(/\r?\n/).filter(Boolean)) {
    const release = ref.slice(remotePrefix.length);
    if (semver.valid(release)) {
      branches.push({ release, ref });
    } else {
      console.log(`Ignoring patch branch with an invalid version: ${ref}`);
    }
  }
  return branches;
}

/**
 * Returns a map of package names to versions, for every package in the current
 * workspace whose version on a patch branch differs from the one in the release
 * that the branch patches. This includes packages that were added on the patch
 * branch, since they were then first published from it.
 */
interface PatchPackageJson {
  private?: boolean;
  name?: string;
  version?: string;
}

async function detectPatchVersions(
  repo: Packages,
  release: string,
  ref: string,
): Promise<Map<string, string>> {
  const packagesByPath = new Map(
    repo.packages.map(pkg => [
      path.posix.join(
        path.relative(repo.root.dir, pkg.dir).split(path.sep).join('/'),
        'package.json',
      ),
      pkg,
    ]),
  );

  // Only the package.json files that changed on the branch are read, which
  // keeps this fast even with many patch branches and a partial clone.
  const diffArgs = [
    '--no-renames',
    '--diff-filter=AM',
    `v${release}`,
    ref,
    '--',
    ':(glob)**/package.json',
  ];
  const { stdout: diffStr } = await execFile(
    'git',
    ['diff', '--name-status', ...diffArgs],
    { cwd: repo.root.dir },
  );

  // In a partial clone, each read below would otherwise fetch its blob from
  // the remote one by one. Diffing the contents fetches them all in one batch.
  await execFile('git', ['diff', '--numstat', ...diffArgs], {
    cwd: repo.root.dir,
  });

  const readPackageJson = async (
    rev: string,
    pkgJsonPath: string,
  ): Promise<PatchPackageJson> => {
    const args = ['show', `${rev}:${pkgJsonPath}`];
    const { stdout } = await execFile('git', args, { cwd: repo.root.dir });
    return JSON.parse(stdout) as PatchPackageJson;
  };

  const patchVersions = new Map<string, string>();
  for (const line of diffStr.split(/\r?\n/).filter(Boolean)) {
    const [status, pkgJsonPath] = line.split('\t');
    const pkg = packagesByPath.get(pkgJsonPath);
    if (!pkg) {
      continue;
    }

    const patchPkgJson = await readPackageJson(ref, pkgJsonPath);
    if (patchPkgJson.private) {
      continue;
    }
    if (patchPkgJson.name !== pkg.packageJson.name) {
      console.log(
        `Ignoring ${patchPkgJson.name} on ${ref}, a different package now lives at ${pkgJsonPath}`,
      );
      continue;
    }
    if (status === 'M') {
      const basePkgJson = await readPackageJson(`v${release}`, pkgJsonPath);
      if (basePkgJson.version === patchPkgJson.version) {
        continue;
      }
    }
    if (!patchPkgJson.name || !patchPkgJson.version) {
      console.log(`Skipping ${pkgJsonPath} on ${ref}, missing name or version`);
      continue;
    }
    patchVersions.set(patchPkgJson.name, patchPkgJson.version);
  }

  return patchVersions;
}

/**
 * Bumps up the versions of packages to account for versions that have been
 * published from patch branches.
 *
 * A patch from the current release line is built from the same release that
 * the main branch is based on, so we catch up to it. A patch from an older release line is a
 * different build, with that line's dependencies, so we move past it even if
 * we are at the same version. Otherwise `^` ranges in apps on the current
 * release would resolve to the older line's build.
 */
export interface PatchBump {
  version: string;
  fromOlderRelease: boolean;
}

interface PendingVersionBump {
  targetVersion: string;
  targetRange: string;
  changelogMessage: string;
}

async function applyPatchVersions(
  repo: Packages,
  patchVersions: Map<string, PatchBump>,
): Promise<void> {
  const pendingVersionBumps = new Map<string, PendingVersionBump>();

  for (const [name, patch] of patchVersions) {
    const pkg = repo.packages.find(p => p.packageJson.name === name);
    if (!pkg) {
      throw new Error(`Package ${name} not found`);
    }

    if (!semver.valid(patch.version)) {
      throw new Error(
        `Invalid base version ${patch.version} for package ${name}`,
      );
    }

    const isAhead = patch.fromOlderRelease
      ? semver.gt(pkg.packageJson.version, patch.version)
      : semver.gte(pkg.packageJson.version, patch.version);
    if (isAhead) {
      console.log(
        `No need to bump ${name} ${pkg.packageJson.version} is already ahead of ${patch.version}`,
      );
      continue;
    }

    let targetVersion = patch.version;

    // If we're currently in a pre-release we need to manually execute the
    // patch bump up to the next version. And we also need to make sure we
    // resume the releases at the same pre-release tag.
    const currentPrerelease = semver.prerelease(pkg.packageJson.version);
    if (currentPrerelease) {
      const parsed = semver.parse(targetVersion);
      if (!parsed) {
        throw new Error(`Invalid version ${targetVersion} for package ${name}`);
      }
      parsed.inc('patch');
      parsed.prerelease = currentPrerelease;
      targetVersion = parsed.format();
    } else if (patch.fromOlderRelease) {
      const incremented = semver.inc(targetVersion, 'patch');
      if (!incremented) {
        throw new Error(`Invalid version ${targetVersion} for package ${name}`);
      }
      targetVersion = incremented;
    }

    pendingVersionBumps.set(name, {
      targetVersion,
      targetRange: `^${targetVersion}`,
      changelogMessage: patch.fromOlderRelease
        ? 'Bumped version to move past a patch release from an older release line.'
        : 'Bumped version to account for a patch release.',
    });
  }

  const writablePackages = [repo.root, ...repo.packages];

  for (const { dir, packageJson } of writablePackages) {
    let hasChanges = false;

    if (pendingVersionBumps.has(packageJson.name)) {
      const { targetVersion, changelogMessage } = pendingVersionBumps.get(
        packageJson.name,
      )!;
      packageJson.version = targetVersion;
      const changelogPath = path.resolve(dir, 'CHANGELOG.md');
      const changelog = await fs.readFile(changelogPath, 'utf8');
      const titleEnd = changelog.indexOf('\n');
      if (titleEnd === -1) {
        throw new Error(`Invalid changelog for ${packageJson.name}`);
      }
      const entry = `\n## ${targetVersion}\n\n### Patch Changes\n\n- ${changelogMessage}\n`;
      await fs.writeFile(
        changelogPath,
        `${changelog.slice(0, titleEnd + 1)}${entry}${changelog.slice(
          titleEnd + 1,
        )}`,
      );
      hasChanges = true;
    }

    for (const depType of DEPENDENCY_TYPES) {
      const deps = packageJson[depType];
      for (const depName of Object.keys(deps ?? {})) {
        const currentRange = deps?.[depName];
        if (currentRange === undefined) {
          continue;
        }
        if (
          currentRange === '*' ||
          currentRange === '' ||
          currentRange.startsWith('workspace:')
        ) {
          continue;
        }

        if (pendingVersionBumps.has(depName)) {
          const pendingBump = pendingVersionBumps.get(depName)!;
          console.log(
            `Replacing ${depName} ${currentRange} with ${pendingBump.targetRange} in ${depType} of ${packageJson.name}`,
          );
          if (deps) {
            deps[depName] = pendingBump.targetRange;
            hasChanges = true;
          }
        }
      }
    }

    if (hasChanges) {
      await fs.writeJson(path.resolve(dir, 'package.json'), packageJson, {
        spaces: 2,
        encoding: 'utf8',
      });
    }
  }
}

/**
 * Detects any package versions that have been published from patch branches,
 * and then bumps all packages in the repo accordingly. This includes the patch
 * branches of older release lines, since a fix that is backported to an older
 * line can be published with a version that is ahead of the current one.
 */
async function updatePackageVersions(repo: Packages): Promise<void> {
  const currentRelease = await findCurrentReleaseVersion(repo);
  console.log(`Current release version: ${currentRelease}`);

  const patchVersions = new Map<string, PatchBump>();
  for (const { release, ref } of await findPatchBranches(repo)) {
    const fromOlderRelease = semver.lt(release, currentRelease);
    const branchVersions = await detectPatchVersions(repo, release, ref);
    for (const [name, version] of branchVersions) {
      console.log(`Found ${name}@${version} on ${ref}`);
      const known = patchVersions.get(name);
      if (!known || semver.gt(version, known.version)) {
        patchVersions.set(name, { version, fromOlderRelease });
      } else if (semver.eq(version, known.version) && fromOlderRelease) {
        // Moving past the version is always safe, catching up to it is not
        known.fromOlderRelease = true;
      }
    }
  }

  if (patchVersions.size > 0) {
    await applyPatchVersions(repo, patchVersions);
  } else {
    console.log('No patched packages found on any patch branch');
  }
}

/**
 * Returns the mode and tag that is currently set
 * in the .changeset/pre.json file
 */
async function getPreInfo(
  repo: Packages,
): Promise<{ mode?: string; tag?: string }> {
  const pre = path.join(repo.root.dir, '.changeset', 'pre.json');
  if (!(await fs.pathExists(pre))) {
    return { mode: undefined, tag: undefined };
  }

  const { mode, tag } = (await fs.readJson(pre)) as {
    mode?: string;
    tag?: string;
  };
  return { mode, tag };
}

/**
 * Returns the name of the current git branch
 */
async function getCurrentBranch(repo: Packages): Promise<string> {
  const { stdout } = await execFile(
    'git',
    ['rev-parse', '--abbrev-ref', 'HEAD'],
    { cwd: repo.root.dir, shell: true },
  );
  return stdout.trim();
}

/**
 * Bumps the release version in the root package.json.
 *
 * This takes into account whether we're in pre-release mode or on a patch branch.
 */
async function updateBackstageReleaseVersion(
  repo: Packages,
  type: 'minor' | 'patch',
): Promise<void> {
  const { mode: preMode, tag: preTag } = await getPreInfo(repo);

  const { version: currentVersion } = repo.root.packageJson;

  let nextVersion: string | null | undefined;
  if (type === 'minor') {
    if (preMode === 'pre') {
      if (!preTag) {
        throw new Error(
          'Pre-release mode requires a tag in .changeset/pre.json',
        );
      }
      if (semver.prerelease(currentVersion)) {
        nextVersion = semver.inc(currentVersion, 'prerelease', preTag);
      } else {
        nextVersion = semver.inc(currentVersion, 'preminor', preTag);
      }
    } else if (preMode === 'exit') {
      nextVersion = semver.inc(currentVersion, 'patch');
    } else {
      nextVersion = semver.inc(currentVersion, 'minor');
    }
  } else if (type === 'patch') {
    if (preMode) {
      throw new Error(`Unexpected pre mode ${preMode} on current branch`);
    }
    nextVersion = semver.inc(currentVersion, 'patch');
  }

  if (!nextVersion) {
    throw new Error(`Failed to determine next version from ${currentVersion}`);
  }

  await fs.writeJson(
    path.join(repo.root.dir, 'package.json'),
    {
      ...repo.root.packageJson,
      version: nextVersion,
    },
    { spaces: 2, encoding: 'utf8' },
  );
}

/**
 * Ensures that the changesets include a version bump of create-app otherwise
 * generates a new patch changeset for create-app.
 */
async function ensureCreateAppChangeset(): Promise<void> {
  const changesetPath = path.resolve(scriptDir, '../.changeset');
  const fileNames = await fs.readdir(changesetPath);
  const changesetNames = fileNames.filter(
    name => name.endsWith('.md') && name !== 'README.md',
  );

  const changesets = await Promise.all(
    changesetNames.map(async name => {
      const content = await fs.readFile(path.join(changesetPath, name), 'utf8');
      return { name, ...parseChangeset(content) };
    }),
  );

  const excludeList: string[] = [];
  const prePath = path.resolve(changesetPath, 'pre.json');
  if (await fs.pathExists(prePath)) {
    const data = (await fs.readJSON(prePath)) as {
      mode?: string;
      changesets?: string[];
    };
    // Only exclude changesets in pre-release mode.
    if (data.mode === 'pre') {
      excludeList.push(...(data.changesets ?? []).map(name => `${name}.md`));
    }
  }

  const hasCreateAppChanges = changesets
    .filter(({ name }) => !excludeList.includes(name))
    .some(changeset =>
      changeset.releases.some(
        release => release.name === '@backstage/create-app',
      ),
    );

  if (hasCreateAppChanges) {
    console.log(
      'Contains create-app changeset, no need to create additional changeset',
    );
    return;
  }
  const ts = Math.round(new Date().getTime() / 1000);
  const fileName = `create-app-${ts}.md`;
  console.log(`Creating ${fileName}`);
  const data = `---
'@backstage/create-app': patch
---\n
Bumped create-app version.\n`;
  await fs.writeFile(path.join(changesetPath, fileName), data);
}

async function main() {
  const repo = await getPackages(scriptDir);
  const branchName = await getCurrentBranch(repo);
  const isMainBranch = MAIN_BRANCHES.includes(branchName);

  console.log(`Current branch: ${branchName}`);
  if (isMainBranch) {
    console.log('Main release, updating package versions');
    await updatePackageVersions(repo);
    await ensureCreateAppChangeset();
  }

  await updateBackstageReleaseVersion(repo, isMainBranch ? 'minor' : 'patch');
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
