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

import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';
import { resolve as resolvePath } from 'node:path';
import { getPackages, Package } from '@manypkg/get-packages';
import { writeFileSync } from 'node:fs';

type ExtendedPackageJSON = Package['packageJson'] & {
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  backstage?: {
    role: string;
  };
};

const desiredLocalVersionsOfDependencies = {
  '@types/react': '^18.0.0',
  react: '^18.0.2',
  'react-dom': '^18.0.2',
};

const peerDependencies = {
  '@types/react': '^18.0.0',
  react: '^18.0.0',
  'react-dom': '^18.0.0',
};

// Packages that still support React 17, which are the old frontend system APIs
const peerDependenciesReact17And18 = {
  '@types/react': '^17.0.0 || ^18.0.0',
  react: '^17.0.0 || ^18.0.0',
  'react-dom': '^17.0.0 || ^18.0.0',
};

const react17Packages = new Set([
  '@backstage/core-app-api',
  '@backstage/core-compat-api',
  '@backstage/core-components',
  '@backstage/core-plugin-api',
]);

const groupsOfPeerDependencies = [['@types/react', 'react', 'react-dom']];

const optionalPeerDependencies = new Set(['@types/react']);

const isOptional = (dep: string) => {
  return optionalPeerDependencies.has(dep);
};

const isMarkedAsOptional = (dep: string, packageJson: ExtendedPackageJSON) => {
  return packageJson.peerDependenciesMeta?.[dep]?.optional;
};

const isDevDependency = (dep: string, packageJson: ExtendedPackageJSON) => {
  return !!packageJson.devDependencies?.[dep];
};

const isProdDependency = (dep: string, packageJson: ExtendedPackageJSON) => {
  return !!packageJson.dependencies?.[dep];
};

const isPeerDependency = (dep: string, packageJson: ExtendedPackageJSON) => {
  return !!packageJson.peerDependencies?.[dep];
};

const isStandaloneApplication = (packageJson: ExtendedPackageJSON) => {
  return ['cli', 'frontend', 'backend'].includes(
    packageJson.backstage?.role || '',
  );
};

const matchesDependency = (dep: string, packageJson: ExtendedPackageJSON) => {
  return (
    packageJson.devDependencies &&
    packageJson.devDependencies[dep] ===
      desiredLocalVersionsOfDependencies[
        dep as keyof typeof desiredLocalVersionsOfDependencies
      ]
  );
};

const getExpectedPeerDependencies = (packageJson: ExtendedPackageJSON) => {
  if (react17Packages.has(packageJson.name!)) {
    return peerDependenciesReact17And18;
  }
  return peerDependencies;
};

const matchesPeerDependency = (
  dep: string,
  packageJson: ExtendedPackageJSON,
) => {
  const expected = getExpectedPeerDependencies(packageJson);
  return (
    packageJson.peerDependencies &&
    packageJson.peerDependencies[dep] === expected[dep as keyof typeof expected]
  );
};

const peerDeps = async ({ fix }: { fix: boolean }) => {
  let failed = false;
  const attemptToApplyFix = (fn: () => void) => {
    if (fix) {
      fn();
    } else {
      failed = true;
    }
  };
  const { packages } = await getPackages(resolvePath('.'));

  const packagesWithRelevantDependencies = [];

  for (const pkg of packages) {
    if (isStandaloneApplication(pkg.packageJson as ExtendedPackageJSON)) {
      // Standalone applications are not expected to have peer dependencies.
      continue;
    }

    const dependencies = {
      ...pkg.packageJson.dependencies,
      ...pkg.packageJson.devDependencies,
      ...pkg.packageJson.peerDependencies,
    };
    for (const dep in peerDependencies) {
      // Check against all packages that use dependencies that are in the peerDependencies list.
      if (dependencies?.[dep]) {
        packagesWithRelevantDependencies.push(pkg);
        break;
      }
    }
  }

  for (const pkg of packagesWithRelevantDependencies) {
    const packageJson = pkg.packageJson as ExtendedPackageJSON;
    const expectedPeerDeps = getExpectedPeerDependencies(packageJson);
    const allDeps = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
      ...packageJson.peerDependencies,
    };
    for (const dep of Object.keys(peerDependencies)) {
      const isReferencedInPackage = !!allDeps[dep];
      const isInGroupWithReferencedDep = groupsOfPeerDependencies.some(
        group =>
          group.includes(dep) && group.some(groupDep => !!allDeps[groupDep]),
      );

      if (!isReferencedInPackage && !isInGroupWithReferencedDep) {
        continue;
      }

      // Validate that the peer dependencies are present.
      if (isPeerDependency(dep, packageJson)) {
        if (isOptional(dep) && !isMarkedAsOptional(dep, packageJson)) {
          console.error(
            `Optional peer dependency ${dep} in ${pkg.packageJson.name} is not marked as optional`,
          );
          attemptToApplyFix(() => {
            packageJson.peerDependenciesMeta =
              packageJson.peerDependenciesMeta || {};
            packageJson.peerDependenciesMeta[dep] = { optional: true };
          });
        } else if (!isOptional(dep) && isMarkedAsOptional(dep, packageJson)) {
          console.error(
            `Peer dependency ${dep} in ${pkg.packageJson.name} is marked as optional but should not be`,
          );
          attemptToApplyFix(() => {
            packageJson.peerDependenciesMeta =
              packageJson.peerDependenciesMeta || {};
            delete packageJson.peerDependenciesMeta[dep];
          });
        }
        if (!isDevDependency(dep, packageJson)) {
          console.error(
            `Peer dependency ${dep} in ${pkg.packageJson.name} is not listed as a devDependency`,
          );
          attemptToApplyFix(() => {
            delete packageJson.dependencies?.[dep];
            packageJson.devDependencies = packageJson.devDependencies || {};
            packageJson.devDependencies[dep] =
              desiredLocalVersionsOfDependencies[
                dep as keyof typeof desiredLocalVersionsOfDependencies
              ];
          });
        } else if (isProdDependency(dep, packageJson)) {
          console.error(
            `Peer dependency ${dep} in ${pkg.packageJson.name} is listed as a dependency`,
          );
          attemptToApplyFix(() => {
            delete packageJson.dependencies?.[dep];
          });
        }

        const groups = groupsOfPeerDependencies.filter(group =>
          group.includes(dep),
        );
        if (groups.length) {
          for (const group of groups) {
            for (const groupDep of group) {
              if (!isPeerDependency(groupDep, packageJson)) {
                console.error(
                  `Peer dependency ${groupDep} in ${pkg.packageJson.name} is missing`,
                );
                attemptToApplyFix(() => {
                  packageJson.peerDependencies =
                    packageJson.peerDependencies || {};
                  packageJson.peerDependencies[groupDep] =
                    expectedPeerDeps[groupDep as keyof typeof expectedPeerDeps];
                });
              }
            }
          }
        }

        if (!matchesDependency(dep, packageJson)) {
          console.error(
            `Incorrect dependency ${dep} in ${pkg.packageJson.name}`,
          );
          attemptToApplyFix(() => {
            packageJson.devDependencies = packageJson.devDependencies || {};
            packageJson.devDependencies[dep] =
              desiredLocalVersionsOfDependencies[
                dep as keyof typeof desiredLocalVersionsOfDependencies
              ];
          });
        }

        if (!matchesPeerDependency(dep, packageJson)) {
          console.error(
            `Incorrect peer dependency ${dep} in ${pkg.packageJson.name}`,
          );
          attemptToApplyFix(() => {
            packageJson.peerDependencies = packageJson.peerDependencies || {};
            packageJson.peerDependencies[dep] =
              expectedPeerDeps[dep as keyof typeof expectedPeerDeps];
          });
        }
      } else {
        console.error(
          `Missing peer dependency ${dep} in ${pkg.packageJson.name}`,
        );
        attemptToApplyFix(() => {
          packageJson.peerDependencies = packageJson.peerDependencies || {};
          packageJson.peerDependencies[dep] =
            expectedPeerDeps[dep as keyof typeof expectedPeerDeps];
        });
      }
    }
    if (fix) {
      writeFileSync(
        resolvePath(pkg.dir, 'package.json'),
        `${JSON.stringify(packageJson, null, 2)}\n`,
      );
    }
  }

  if (failed) {
    console.error('Some packages have incorrect peer dependencies');
    process.exit(1);
  }
};

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: { fix },
  } = cli(
    {
      name: info.usage,
      flags: {
        fix: {
          type: Boolean,
          description: 'Fix the issues found',
        },
      },
    },
    undefined,
    args,
  );

  await peerDeps({ fix: Boolean(fix) });
};
