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

import { cli } from 'cleye';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';
import { PackageGraph } from '@backstage/cli-node';
import { runOutput, targetPaths } from '@backstage/cli-common';
import type { CliCommandContext } from '@backstage/cli-node';

// The command isn't necessarily in the PATH, e.g. in a package directory
function findPrettier() {
  try {
    const packageJsonPath = require.resolve('prettier/package.json', {
      paths: [targetPaths.installationRootDir],
    });
    const { bin } = fs.readJsonSync(packageJsonPath);
    return resolvePath(
      packageJsonPath,
      '..',
      typeof bin === 'string' ? bin : bin.prettier,
    );
  } catch {
    return undefined;
  }
}

const PREFIX = `module.exports = require('@backstage/cli-module-eslint/config/factory')`;

const LEGACY_CONFIGS = [
  '@backstage/cli/config/eslint.js',
  '@backstage/cli/config/eslint.backend.js',
];

// Each .eslintrc.js resolved the legacy configs from its own package
// directory, so resolve them from there to get the same paths. A package
// that can't resolve the CLI can't extend them either.
function resolveLegacyConfigs(dir: string): string[] {
  return LEGACY_CONFIGS.flatMap(config => {
    try {
      return [require.resolve(config, { paths: [dir] })];
    } catch {
      return [];
    }
  });
}

export default async ({ args, info }: CliCommandContext) => {
  cli({ name: info.usage, booleanFlagNegation: true }, undefined, args);
  const packages = await PackageGraph.listTargetPackages();

  const configPaths = new Array<string>();
  await Promise.all(
    packages.map(async ({ dir, packageJson }) => {
      const configPath = resolvePath(dir, '.eslintrc.js');
      if (!(await fs.pathExists(configPath))) {
        console.log(`Skipping ${packageJson.name}, missing .eslintrc.js`);
        return;
      }
      let existingConfig: Record<string, unknown>;
      try {
        existingConfig = require(configPath);
      } catch (error) {
        console.log(
          `Skipping ${packageJson.name}, failed to load .eslintrc.js, ${error}`,
        );
        return;
      }

      // Only transform configs that extend the old config files, and
      // we remove that entry from the extends array.
      const oldConfigs = resolveLegacyConfigs(dir);
      const extendsArray = (existingConfig.extends as string[]) ?? [];
      const extendIndex = extendsArray.findIndex(p => oldConfigs.includes(p));
      if (extendIndex === -1) {
        console.log(
          `Skipping ${packageJson.name}, .eslintrc.js does not extend the legacy config`,
        );
        return;
      }
      extendsArray.splice(extendIndex, 1);
      if (extendsArray.length === 0) {
        delete existingConfig.extends;
      }

      if (Object.keys(existingConfig).length > 0) {
        await fs.writeFile(
          configPath,
          `${PREFIX}(__dirname, ${JSON.stringify(existingConfig, null, 2)});\n`,
        );
      } else {
        await fs.writeFile(configPath, `${PREFIX}(__dirname);\n`);
      }
      configPaths.push(configPath);
    }),
  );

  // If prettier is present in the project, then we run that too
  const prettierPath = configPaths.length > 0 && findPrettier();
  if (prettierPath) {
    await runOutput([
      process.execPath,
      prettierPath,
      '--write',
      ...configPaths,
    ]);
  }

  if (configPaths.length > 0) {
    console.log(`Updated ${configPaths.length} package lint config(s)`);
    console.log(
      `The lint config factory is provided by @backstage/cli-module-eslint, which is part of @backstage/cli-defaults`,
    );
  }
};
