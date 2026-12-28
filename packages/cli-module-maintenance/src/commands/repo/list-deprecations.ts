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

import chalk from 'chalk';
import type { ESLint } from 'eslint';
import { cli } from 'cleye';
import globby from 'globby';
import { dirname, relative as relativePath } from 'node:path';
import { PackageGraph } from '@backstage/cli-node';
import { targetPaths } from '@backstage/cli-common';
import type { CliCommandContext } from '@backstage/cli-node';

// The ESLint 8 type definitions don't include `loadESLint` from ESLint 8.57,
// only describe the options of the `.eslintrc` implementation, and don't
// include `findConfigFile` from the flat config implementation.
type LoadESLint = (options: { cwd: string }) => Promise<{
  new (options: {
    cwd: string;
    plugins?: Record<string, ESLint.Plugin>;
    overrideConfig?: object;
    extensions?: string[];
  }): ESLint & { findConfigFile?(): Promise<string | undefined> };
  configType: 'flat' | 'eslintrc';
}>;

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: { json },
  } = cli(
    {
      name: info.usage,
      booleanFlagNegation: true,
      flags: {
        json: { type: Boolean, description: 'Output as JSON' },
      },
    },
    undefined,
    args,
  );

  const packages = await PackageGraph.listTargetPackages();

  const { loadESLint } = require('eslint') as { loadESLint: LoadESLint };
  const project = [targetPaths.resolveInstallationRoot('tsconfig.json')];
  const ruleId = '@typescript-eslint/no-deprecated';
  const extensions = ['jsx', 'ts', 'tsx', 'mjs', 'cjs', 'mts', 'cts'];
  const files = [`**/*.{${extensions.join(',')}}`];

  // The ESLint instances are reused for packages with the same config format,
  // and with flat config also the same config file and TypeScript plugin
  let eslintrcInstance: ESLint | undefined;
  const flatInstances = new Map<
    string,
    { projectESLint: ESLint; instances: Map<object, ESLint> }
  >();

  // Lints the package in the given directory. The config format is picked for
  // each package, like `repo lint` does.
  async function lintPackage(dir: string): Promise<ESLint.LintResult[]> {
    const ESLint = await loadESLint({ cwd: dir });
    if (ESLint.configType === 'eslintrc') {
      eslintrcInstance ??= new ESLint({
        cwd: targetPaths.dir,
        // Provided here since it would otherwise be looked up from the project
        plugins: {
          '@typescript-eslint': require('@typescript-eslint/eslint-plugin'),
        },
        overrideConfig: {
          plugins: ['@typescript-eslint'],
          rules: {
            [ruleId]: 'error',
          },
          parserOptions: { project },
        },
        extensions,
      });
      return eslintrcInstance.lintFiles(dir);
    }

    // Flat config is looked up from the working directory, so the instances
    // are created for each config file, with its directory as the working
    // directory
    const configFile = await new ESLint({ cwd: dir }).findConfigFile?.();
    const cwd = configFile ? dirname(configFile) : dir;
    let flat = flatInstances.get(cwd);
    if (!flat) {
      flat = {
        projectESLint: new ESLint({ cwd, overrideConfig: { files } }),
        instances: new Map(),
      };
      flatInstances.set(cwd, flat);
    }

    // Flat config rejects a second copy of a plugin under the same name. If the
    // project config registers the TypeScript plugin for a file, that copy is
    // used, which also keeps the rule ID that inline disable comments refer to.
    // Config objects can apply to some paths only, so the plugin is looked up
    // for each file, and the files are linted in groups by plugin.
    const paths = await globby(files, {
      cwd: dir,
      absolute: true,
      dot: true,
      ignore: ['**/node_modules/**', '**/.git/**'],
    });
    const pathsByPlugin = new Map<object, string[]>();
    for (const path of paths) {
      // Files that the project config ignores have no config
      const projectConfig = await flat.projectESLint.calculateConfigForFile(
        path,
      );
      if (!projectConfig) {
        continue;
      }
      const plugin: object =
        projectConfig.plugins?.['@typescript-eslint'] ??
        require('@typescript-eslint/eslint-plugin');
      const pluginPaths = pathsByPlugin.get(plugin);
      if (pluginPaths) {
        pluginPaths.push(path);
      } else {
        pathsByPlugin.set(plugin, [path]);
      }
    }

    const results = [];
    for (const [plugin, pluginPaths] of pathsByPlugin) {
      let eslint = flat.instances.get(plugin);
      if (!eslint) {
        eslint = new ESLint({
          cwd,
          overrideConfig: {
            files,
            plugins: { '@typescript-eslint': plugin },
            languageOptions: {
              parser: require('@typescript-eslint/parser'),
              parserOptions: { project, projectService: false },
            },
            rules: { [ruleId]: 'error' },
          },
        });
        flat.instances.set(plugin, eslint);
      }
      results.push(...(await eslint.lintFiles(pluginPaths)));
    }
    return results.sort((a, b) => a.filePath.localeCompare(b.filePath));
  }

  const { stderr } = process;
  if (stderr.isTTY) {
    stderr.write('Initializing TypeScript...');
  }

  const deprecations = [];
  const parseWarnings = [];
  for (const [index, pkg] of packages.entries()) {
    const results = await lintPackage(pkg.dir);
    for (const result of results) {
      for (const message of result.messages) {
        if (message.ruleId !== ruleId) {
          continue;
        }

        const path = relativePath(
          targetPaths.installationRootDir,
          result.filePath,
        );
        deprecations.push({
          path,
          message: message.message,
          line: message.line,
          column: message.column,
        });
      }
    }

    // Files that fail to parse aren't checked, which can be caused by a config
    // that doesn't apply to the package, so they're summarized for each package
    const parseErrors = results.flatMap(result =>
      result.messages
        .filter(message => message.fatal)
        .map(message => ({ filePath: result.filePath, message })),
    );
    if (parseErrors.length > 0) {
      const [{ filePath, message }] = parseErrors;
      const path = relativePath(targetPaths.installationRootDir, filePath);
      const location = message.line
        ? `${path}:${message.line}:${message.column}`
        : path;
      const pkgPath =
        relativePath(targetPaths.installationRootDir, pkg.dir) || '.';
      parseWarnings.push(
        `${chalk.red(
          `Skipped ${parseErrors.length} file(s) in ${pkgPath} that failed to parse`,
        )}, for example ${location} - ${message.message.split('\n')[0]}`,
      );
    }

    if (stderr.isTTY) {
      stderr.clearLine(0);
      stderr.cursorTo(0);
      stderr.write(`Scanning packages ${index + 1}/${packages.length}`);
    }
  }

  if (stderr.isTTY) {
    stderr.clearLine(0);
    stderr.cursorTo(0);
  }

  for (const warning of parseWarnings) {
    console.warn(warning);
  }

  if (json) {
    console.log(JSON.stringify(deprecations, null, 2));
  } else {
    for (const d of deprecations) {
      const location = `${d.path}:${d.line}:${d.column}`;
      const wrappedMessage = d.message.replace(/\r?\n\s*/g, ' ');
      console.log(`${location} - ${chalk.yellow(wrappedMessage)}`);
    }
  }

  if (deprecations.length > 0) {
    process.exit(1);
  }
};
