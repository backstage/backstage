/*
 * Copyright 2020 The Backstage Authors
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

import { targetPaths } from '@backstage/cli-common';
import { PackageGraph } from '@backstage/cli-node';
import { cli } from 'cleye';

export default async ({
  args,
  info,
}: import('@backstage/cli-node').CliCommandContext) => {
  const {
    flags: { publish, check },
  } = cli(
    {
      name: info.usage,
      booleanFlagNegation: true,
      flags: {
        publish: {
          type: Boolean,
          description:
            'Enable additional fixes that only apply when publishing packages',
        },
        check: {
          type: Boolean,
          description:
            'Fail if any packages would have been changed by the command',
        },
      },
    },
    undefined,
    args,
  );

  console.warn(
    [
      'WARNING: backstage-cli repo fix is deprecated and will be removed soon.',
      'Configure @backstage/monorepolint-rules in your workspace.',
      check
        ? 'Use "mrl check" to check without writing files.'
        : 'Use "mrl check --fix" to apply fixes.',
      'Migration guide: https://backstage.io/docs/tooling/package-metadata/#migrating-from-repo-fix',
    ].join('\n'),
  );

  const [backstage, { WorkspaceContextImpl }, { SimpleHost }, packages] =
    await Promise.all([
      import('@backstage/monorepolint-rules'),
      import('@monorepolint/core'),
      import('@monorepolint/utils'),
      PackageGraph.listTargetPackages(),
    ]);

  // Keep the CLI's installation boundaries and standalone package support
  // while using the same rules as a workspace running Monorepolint directly.
  class InstallationContext extends WorkspaceContextImpl {
    async getWorkspacePackageDirs() {
      return packages.map(pkg => pkg.dir);
    }
  }

  // Preserve the original opt-in checks for callers of the deprecated command.
  const rules = publish
    ? backstage.recommended()
    : [
        backstage.packageRole({}),
        backstage.packageExports({}),
        backstage.sideEffects({}),
        backstage.eslintFactoryPath({}),
      ];
  const workspace = new InstallationContext(
    targetPaths.installationRootDir,
    { rules, fix: !check },
    new SimpleHost(),
  );
  for (const rule of rules) {
    if (rule.ruleEntry.includeWorkspaceRoot) {
      await rule.check(workspace);
    }
  }
  for (const { dir } of packages) {
    const context = workspace.createChildContext(dir);
    for (const rule of rules) {
      await rule.check(context);
    }
  }
  if (workspace.isFailure()) {
    process.exitCode = 1;
  }
};
