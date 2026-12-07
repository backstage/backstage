/*
 * Copyright 2025 The Backstage Authors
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

import { cli } from 'cleye';
import { version as infoModuleVersion } from '../../package.json';
import os from 'node:os';
import { runOutput, targetPaths, findOwnPaths } from '@backstage/cli-common';
import {
  BackstagePackageJson,
  Lockfile,
  PackageGraph,
} from '@backstage/cli-node';
import { minimatch } from 'minimatch';
import fs from 'fs-extra';
import { env } from 'node:process';
import {
  getManifestByVersion,
  type ReleaseManifest,
} from '@backstage/release-manifests';
import type { CliCommandContext } from '@backstage/cli-node';
import {
  addUncomparedPackages,
  applyProvenance,
  buildReleaseMap,
  countEarliestReleases,
  countStatuses,
  formatCounts,
  formatDependencyTable,
  formatProvenance,
  type ReleaseMap,
} from '../lib/releaseMap';
import { fetchReleaseWindow, findEarliestReleases } from '../lib/releaseWindow';
import type { ReleaseWindow } from '../lib/releaseWindow';

/**
 * The release manifest to compare against. A manifest file takes precedence over
 * the network, which keeps the command usable without registry access and lets
 * the tests run offline.
 */
async function loadReleaseManifest(version: string): Promise<ReleaseManifest> {
  if (env.BACKSTAGE_MANIFEST_FILE) {
    return fs.readJson(env.BACKSTAGE_MANIFEST_FILE);
  }
  return getManifestByVersion({
    version,
    versionsBaseUrl: env.BACKSTAGE_VERSIONS_BASE_URL,
  });
}

/**
 * Attempts to read package.json from node_modules for a given package name.
 * Returns undefined if the package.json cannot be read.
 */
function tryReadPackageJson(
  packageName: string,
  targetPath: string,
): BackstagePackageJson | undefined {
  try {
    return require(require.resolve(`${packageName}/package.json`, {
      paths: [targetPath],
    }));
  } catch {
    return undefined;
  }
}

/**
 * Checks if a package has a backstage field in its package.json
 */
function hasBackstageField(packageName: string, targetPath: string): boolean {
  const pkg = tryReadPackageJson(packageName, targetPath);
  return pkg?.backstage !== undefined;
}

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: { include, format, releaseMap: releaseMapFlag },
  } = cli(
    {
      name: info.usage,
      booleanFlagNegation: true,
      flags: {
        include: {
          type: [String],
          description:
            'Glob patterns for additional packages to include (e.g., @spotify/backstage*)',
        },
        format: {
          type: String,
          description: 'Output format (text or json)',
          default: 'text',
        },
        releaseMap: {
          type: Boolean,
          description:
            'Compare installed package versions against the release in backstage.json, fetching release manifests from the network',
        },
      },
    },
    undefined,
    args,
  );

  const options = {
    include,
    format: format as 'text' | 'json',
    releaseMap: Boolean(releaseMapFlag),
  };

  await new Promise(async () => {
    const yarnVersion = await runOutput(['yarn', '--version']);
    /* eslint-disable-next-line no-restricted-syntax */
    const isLocal = fs.existsSync(findOwnPaths(__dirname).resolve('./src'));

    const backstageFile = targetPaths.resolveRoot('backstage.json');
    let backstageVersion = 'N/A';
    if (fs.existsSync(backstageFile)) {
      try {
        const backstageJson = await fs.readJSON(backstageFile);
        backstageVersion = backstageJson.version ?? 'N/A';
      } catch (error) {
        if (options.format !== 'json') {
          console.warn(
            'The "backstage.json" file is not in the expected format',
          );
          console.log();
        }
      }
    }

    // Try to resolve the CLI package version — it may not be installed
    // when this module is executed standalone.
    let cliVersion: string | undefined;
    try {
      cliVersion = (
        require(require.resolve('@backstage/cli/package.json', {
          paths: [process.cwd()],
        })) as { version: string }
      ).version;
    } catch {
      /* not available */
    }

    const systemInfo = {
      os: `${os.type} ${os.release} - ${os.platform}/${os.arch}`,
      node: process.version,
      yarn: yarnVersion,
      ...(cliVersion
        ? { cli: { version: cliVersion, local: isLocal } }
        : undefined),
      infoModuleVersion,
      backstage: backstageVersion,
    };

    const lockfilePath = targetPaths.resolveRoot('yarn.lock');
    const lockfile = await Lockfile.load(lockfilePath);
    const targetPath = targetPaths.rootDir;

    // Get workspace package names and their versions
    const workspacePackages = new Map<string, string>();
    try {
      const packages = await PackageGraph.listTargetPackages();
      for (const pkg of packages) {
        workspacePackages.set(pkg.packageJson.name, pkg.packageJson.version);
      }
    } catch {
      // If we can't list workspace packages, continue without them
    }

    // Collect all package names from lockfile
    const allPackages = [...lockfile.keys()];
    const includePatterns = options.include || [];

    // Collect installed (non-local) packages
    const installedDeps = new Set<string>();
    // Collect local workspace packages
    const localDeps = new Set<string>();

    // Process @backstage/* packages
    for (const pkg of allPackages) {
      if (pkg.startsWith('@backstage/')) {
        if (workspacePackages.has(pkg)) {
          localDeps.add(pkg);
        } else {
          installedDeps.add(pkg);
        }
      }
    }

    // Process packages matching --include patterns
    for (const pattern of includePatterns) {
      for (const pkg of allPackages) {
        if (minimatch(pkg, pattern)) {
          if (workspacePackages.has(pkg)) {
            localDeps.add(pkg);
          } else {
            installedDeps.add(pkg);
          }
        }
      }
    }

    // Process packages with backstage field in their package.json
    for (const pkg of allPackages) {
      // Skip @backstage/* packages (already processed above)
      if (pkg.startsWith('@backstage/')) {
        continue;
      }
      if (workspacePackages.has(pkg)) {
        // Check if local package has backstage field
        if (hasBackstageField(pkg, targetPath)) {
          localDeps.add(pkg);
        }
      } else if (hasBackstageField(pkg, targetPath)) {
        installedDeps.add(pkg);
      }
    }

    // Helper to get versions for a package as an array of objects
    const getVersions = (dep: string): Array<{ version: string }> => {
      const entries = lockfile.get(dep);
      if (!entries) {
        return [{ version: 'unknown' }];
      }
      const versions = [...new Set(entries.map(i => i.version))];
      return versions.map(v => ({ version: v }));
    };

    const sortedInstalled = [...installedDeps].sort();
    const sortedLocal = [...localDeps].sort();

    // With --release-map, compare the installed @backstage packages against the
    // release named in backstage.json, then against every release up to the
    // newest one to see where the drifted versions came from. The anchor fetch
    // is one request and the window is several, so every failure has to leave
    // the rest of the output intact: people run `info` when something is already
    // wrong, sometimes without registry access.
    const allInstalledVersions = new Map<string, string[]>(
      sortedInstalled.map(name => [
        name,
        (lockfile.get(name) ?? []).map(entry => entry.version),
      ]),
    );
    // A manifest only describes @backstage packages, so the comparison and the
    // window scan take that subset; the table still has to list every installed
    // package the plain output lists, including `--include` matches.
    const installedVersions = new Map(
      [...allInstalledVersions].filter(([name]) =>
        name.startsWith('@backstage/'),
      ),
    );

    let releaseMap: ReleaseMap | undefined;
    let releaseWindow: ReleaseWindow | undefined;
    let releaseMapNote: string | undefined;
    if (options.releaseMap) {
      if (backstageVersion === 'N/A') {
        releaseMapNote = 'skipped, backstage.json does not name a release';
      } else {
        let anchor: ReleaseManifest | undefined;
        try {
          anchor = await loadReleaseManifest(backstageVersion);
          releaseMap = addUncomparedPackages(
            buildReleaseMap({
              releaseVersion: anchor.releaseVersion,
              manifest: anchor,
              installed: installedVersions,
            }),
            allInstalledVersions,
          );
        } catch (error) {
          releaseMapNote = `unavailable, ${
            error instanceof Error ? error.message : String(error)
          }`;
          console.warn(`Could not build the release map: ${releaseMapNote}`);
        }

        if (anchor && releaseMap) {
          // Only a version ahead of the anchor can gain a release from the scan:
          // applyProvenance answers the rest from the comparison. Seeding the
          // scan with those as well would keep it probing lines for a version no
          // manifest will ever contain, such as a duplicate that is behind or a
          // prerelease, so the early exit would rarely fire.
          const unresolvedVersions = new Set<string>();
          for (const entry of releaseMap.entries) {
            for (const item of entry.versions) {
              if (item.status === 'ahead') {
                unresolvedVersions.add(`${entry.name}@${item.version}`);
              }
            }
          }

          if (env.BACKSTAGE_MANIFEST_FILE) {
            // The variable exists to keep the command off the network, so a
            // window fetch would defeat its purpose.
            releaseWindow = {
              manifests: [anchor],
              missing: [],
              complete: false,
              truncated: false,
            };
          } else {
            try {
              const window = await fetchReleaseWindow({
                anchor,
                versionsBaseUrl: env.BACKSTAGE_VERSIONS_BASE_URL,
                onProgress: message => console.warn(message),
              });
              const { earliest, unavailable } = await findEarliestReleases(
                window,
                unresolvedVersions,
                { versionsBaseUrl: env.BACKSTAGE_VERSIONS_BASE_URL },
              );
              releaseMap = applyProvenance(releaseMap, earliest);
              // A probe that failed is not the end of a release line, so the
              // window has to say the scan stopped rather than reporting a
              // complete scan that simply could not place some versions.
              releaseWindow =
                unavailable.length > 0
                  ? {
                      ...window,
                      missing: [...window.missing, ...unavailable],
                      complete: false,
                    }
                  : window;
            } catch (error) {
              // The comparison against the anchor stands on its own, so a scan
              // that fails only costs the provenance.
              console.warn(
                `Could not scan release manifests: ${
                  error instanceof Error ? error.message : String(error)
                }`,
              );
              releaseWindow = {
                manifests: [anchor],
                missing: [],
                complete: false,
                truncated: false,
              };
            }
          }
        }
      }
    }

    // If format is json, output JSON to stdout
    if (options.format === 'json') {
      const compared = new Map(
        (releaseMap?.entries ?? []).flatMap(entry =>
          entry.versions.map(item => [
            `${entry.name}@${item.version}`,
            { ...item, releasePackageVersion: entry.releasePackageVersion },
          ]),
        ),
      );

      const output = {
        system: systemInfo,
        dependencies: Object.fromEntries(
          sortedInstalled.map(dep => [
            dep,
            getVersions(dep).map(({ version }) => {
              const entry = compared.get(`${dep}@${version}`);
              if (!entry) {
                return { version };
              }
              return {
                version,
                releaseStatus: entry.status,
                ...(entry.releasePackageVersion
                  ? { releasePackageVersion: entry.releasePackageVersion }
                  : undefined),
                ...(entry.fromRelease
                  ? { fromRelease: entry.fromRelease }
                  : undefined),
              };
            }),
          ]),
        ),
        local: Object.fromEntries(
          sortedLocal.map(dep => [
            dep,
            [{ version: workspacePackages.get(dep) ?? 'unknown' }],
          ]),
        ),
        ...(releaseMap
          ? {
              releaseMap: {
                releaseVersion: releaseMap.releaseVersion,
                ...(releaseWindow
                  ? {
                      window: {
                        from: releaseWindow.manifests[0]?.releaseVersion,
                        ...(releaseWindow.newest
                          ? { to: releaseWindow.newest }
                          : undefined),
                        manifestCount: releaseWindow.manifests.length,
                        complete: releaseWindow.complete,
                        ...(releaseWindow.missing.length > 0
                          ? { missing: releaseWindow.missing }
                          : undefined),
                      },
                    }
                  : undefined),
                counts: countStatuses(releaseMap),
                earliestReleases: countEarliestReleases(releaseMap),
              },
            }
          : undefined),
      };

      process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
      return;
    }

    // Print to console
    console.log(`OS:   ${systemInfo.os}`);
    console.log(`node: ${systemInfo.node}`);
    console.log(`yarn: ${systemInfo.yarn}`);
    if (cliVersion) {
      console.log(`cli:  ${cliVersion} (${isLocal ? 'local' : 'installed'})`);
    }
    console.log(`info module: ${infoModuleVersion}`);
    console.log(`backstage:   ${backstageVersion}`);
    console.log();

    // Print installed dependencies. With --release-map the same table gains the
    // version the release ships and, for each installed version, a symbol saying
    // how it compares with that release. The comparison is read in place rather
    // than in a section of its own.
    console.log(
      releaseMap
        ? `Dependencies (compared with ${releaseMap.releaseVersion}):`
        : 'Dependencies:',
    );
    if (!releaseMap && options.releaseMap) {
      console.log(`  (release comparison ${releaseMapNote})`);
    }

    if (releaseMap) {
      const rows = formatDependencyTable(releaseMap);
      if (rows.length === 0) {
        console.log('  (no installed Backstage packages found)');
      } else {
        for (const row of rows) {
          console.log(row);
        }
        console.log(
          `  (${formatCounts(
            countStatuses(releaseMap),
            releaseMap.entries.length,
          )})`,
        );
        if (releaseWindow) {
          for (const line of formatProvenance(releaseMap, releaseWindow)) {
            console.log(line);
          }
        }
      }
    } else if (sortedInstalled.length > 0) {
      const maxLength = Math.max(...sortedInstalled.map(d => d.length));
      for (const dep of sortedInstalled) {
        const versions = getVersions(dep)
          .map(v => v.version)
          .join(', ');
        console.log(`  ${dep.padEnd(maxLength)} ${versions}`);
      }
    } else {
      console.log('  (no installed Backstage packages found)');
    }

    // Print local workspace packages
    if (localDeps.size > 0) {
      console.log();
      console.log('Local:');
      const maxLength = Math.max(...sortedLocal.map(d => d.length));
      for (const dep of sortedLocal) {
        const version = workspacePackages.get(dep) ?? 'unknown';
        console.log(`  ${dep.padEnd(maxLength)} ${version}`);
      }
    }
  });
};
