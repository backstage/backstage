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

import {
  basename,
  resolve as resolvePath,
  relative as relativePath,
} from 'node:path';
import os from 'node:os';
import fs from 'fs-extra';
import pLimit from 'p-limit';
import { collectModulePages } from './moduleHelp';
import { createBinRunner } from '../util';
import { CliHelpPage, CliModel } from './types';
import { targetPaths } from '@backstage/cli-common';
import { generateCliReport } from './generateCliReport';
import { logApiReportInstructions } from '../logApiReportInstructions';
import { logReportDiff } from '../logReportDiff';

export function parseHelpPage(helpPageContent: string) {
  let usage: string | undefined;

  // Commander format: "Usage: backstage-cli ..."
  const commanderUsage = helpPageContent.match(/^\s*Usage: (.*)$/im);
  if (commanderUsage) {
    usage = commanderUsage[1];
  }

  const lines = helpPageContent.split(/\r?\n/);

  let options = new Array<string>();
  const commands = new Array<string>();
  let commandArguments = new Array<string>();

  while (lines.length > 0) {
    while (lines.length > 0 && !lines[0].endsWith(':')) {
      lines.shift();
    }
    if (lines.length > 0) {
      // Start of a new section, e.g. "Options:" or "FLAGS:"
      const sectionName = lines.shift()?.toLowerCase();
      // Take lines until we hit the next section or the end
      const sectionEndIndex = lines.findIndex(
        line => line && !line.match(/^\s/),
      );
      const sectionLines = lines.slice(0, sectionEndIndex);
      lines.splice(0, sectionLines.length);

      // Trim away documentation
      const sectionItems = sectionLines
        .map(line => line.match(/^\s{1,8}(.*?)\s\s+/)?.[1])
        .filter(Boolean) as string[];

      if (sectionName === 'options:' || sectionName === 'flags:') {
        options = sectionItems;
      } else if (sectionName === 'commands:' || sectionName === 'groups:') {
        commands.push(...sectionItems);
      } else if (sectionName === 'arguments:') {
        commandArguments = sectionItems;
      } else if (sectionName === 'usage:') {
        // cleye format: usage line is inside the USAGE: section
        const usageLine = sectionLines.find(l => l.trim().length > 0)?.trim();
        if (usageLine) {
          usage = usageLine;
        }
      } else {
        throw new Error(`Unknown CLI section: ${sectionName}`);
      }
    }
  }

  options.sort();
  commands.sort();
  commandArguments.sort();

  return {
    usage,
    options,
    commands,
    commandArguments,
  };
}

type ModuleCache = Map<string, Promise<Map<string, string> | undefined>>;

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(part => typeof part === 'string' && part.length > 0)
  );
}

function readDiscovery(message: unknown) {
  if (
    !message ||
    typeof message !== 'object' ||
    !('type' in message) ||
    message.type !== 'backstage.cli.discovery' ||
    !('version' in message) ||
    message.version !== 1 ||
    !('name' in message) ||
    typeof message.name !== 'string' ||
    !('commands' in message) ||
    !Array.isArray(message.commands)
  ) {
    return undefined;
  }

  const groups = new Map<string, string[]>();
  const owners = new Map<string, string>();
  for (const entry of message.commands) {
    if (!isStringArray(entry?.path) || !entry.path.length) return undefined;
    const key = JSON.stringify(entry.path);
    if (groups.has(key) || owners.has(key)) return undefined;
    if (isStringArray(entry.children) && entry.module === undefined) {
      groups.set(key, entry.children);
    } else if (
      typeof entry.module === 'string' &&
      entry.children === undefined
    ) {
      owners.set(key, entry.module);
    } else {
      return undefined;
    }
  }
  return { name: message.name, groups, owners };
}

export async function exploreCliHelpPages(
  cwd: string,
  bin: string,
  limit: ReturnType<typeof pLimit>,
  cache?: Map<string, string>,
  modules?: ModuleCache,
): Promise<CliHelpPage[]> {
  const run = createBinRunner(cwd, bin);
  const helpPages = new Array<CliHelpPage>();
  let discovery: ReturnType<typeof readDiscovery>;
  const rootHelp = cache?.get('[]');
  const root = parseHelpPage(rootHelp ?? (await readRootHelp()));

  async function readRootHelp() {
    if (modules && !process.env.BACKSTAGE_CLI_REPORTS_GENERIC) {
      // The ordinary root help doubles as a probe. Generic binaries only
      // need a second call if they fail with an IPC channel attached.
      const probe = createBinRunner(cwd, bin, message => {
        discovery ??= readDiscovery(message);
      });
      const output = await limit(() => probe('--help')).catch(() => undefined);
      if (output?.trim()) return output;
      discovery = undefined;
    }
    return limit(() => run('--help'));
  }

  async function readPage(path: string[]) {
    if (!path.length) return root;
    const key = JSON.stringify(path);
    const content = cache?.get(key);
    if (content) return parseHelpPage(content);

    if (discovery && root.usage === `${discovery.name} [flags...]`) {
      const { name, groups, owners } = discovery;
      // runCli uses the same flags and usage format at every group level.
      const children = groups.get(key);
      if (children) {
        return {
          ...root,
          usage: [name, ...path, '[flags...]'].join(' '),
          commands: children.sort(),
        };
      }
      const owner = owners.get(key);
      const help = owner && (await modules?.get(owner))?.get(key);
      if (owner && help) {
        const page = parseHelpPage(help);
        // Some parsers (e.g. Jest) build usage from the binary's argv.
        const usage = [owner, ...path].join(' ');
        if (page.usage === usage || page.usage?.startsWith(`${usage} `)) {
          return { ...page, usage: name + page.usage.slice(owner.length) };
        }
      }
    }
    return parseHelpPage(await limit(() => run(...path, '--help')));
  }

  async function exploreHelpPage(...path: string[]) {
    const parsed = await readPage(path);
    helpPages.push({ path, ...parsed });

    await Promise.all(
      parsed.commands.map(async fullCommand => {
        const command = fullCommand.split(/[|\s]/)[0];
        if (command !== 'help') {
          await exploreHelpPage(...path, command);
        }
      }),
    );
  }

  await exploreHelpPage();

  helpPages.sort((a, b) => a.path.join(' ').localeCompare(b.path.join(' ')));

  return helpPages;
}

interface CliExtractionOptions {
  packageDirs: string[];
  isLocalBuild: boolean;
}

export async function runCliExtraction({
  packageDirs,
  isLocalBuild,
}: CliExtractionOptions) {
  // Share a single concurrency limiter across all packages so that we run
  // multiple help-page invocations in parallel without exhausting resources.
  const limit = pLimit(os.cpus().length);

  const packages = await Promise.all(
    packageDirs.map(async packageDir => {
      console.log(`## Processing ${packageDir}`);
      const fullDir = targetPaths.resolveInstallationRoot(packageDir);
      const pkgJson = await fs.readJson(resolvePath(fullDir, 'package.json'));

      return { packageDir, fullDir, pkgJson };
    }),
  );
  const inputs = packages.flatMap(({ fullDir, pkgJson }) =>
    pkgJson.backstage?.role === 'cli-module' && typeof pkgJson.bin === 'string'
      ? [{ dir: fullDir, bin: pkgJson.bin, name: pkgJson.name }]
      : [],
  );
  // Start the standalone modules and binary probes concurrently. Only wait
  // for the worker when the command actually comes from a selected module.
  const modulePages = collectModulePages(inputs);
  const byName: ModuleCache = new Map(
    inputs.map(({ name, dir }) => [
      name,
      modulePages.then(pages => pages.get(dir)),
    ]),
  );

  await Promise.all(
    packages.map(async ({ packageDir, fullDir, pkgJson }) => {
      if (!pkgJson.bin) {
        if (pkgJson.backstage?.role === 'cli') {
          throw new Error(
            `CLI package ${pkgJson.name} is missing a "bin" field in its package.json`,
          );
        }
        return;
      }

      const models = new Array<CliModel>();
      if (typeof pkgJson.bin === 'string') {
        const helpPages = await exploreCliHelpPages(
          fullDir,
          pkgJson.bin,
          limit,
          await byName.get(pkgJson.name),
          byName,
        );
        models.push({ name: basename(pkgJson.bin), helpPages });
      } else {
        for (const [name, path] of Object.entries<string>(pkgJson.bin)) {
          const helpPages = await exploreCliHelpPages(
            fullDir,
            path,
            limit,
            undefined,
            byName,
          );
          models.push({ name, helpPages });
        }
      }

      for (const model of models) {
        const report = generateCliReport({ packageName: pkgJson.name, model });

        const reportPath = resolvePath(
          fullDir,
          `cli-report.${models.length === 1 ? '' : `${model.name}.`}md`,
        );
        const existingReport = await fs
          .readFile(reportPath, 'utf8')
          .catch(error => {
            if (error.code === 'ENOENT') {
              return undefined;
            }
            throw error;
          });

        if (existingReport !== report) {
          if (isLocalBuild) {
            console.warn(`CLI report changed for ${packageDir}`);
            await fs.writeFile(reportPath, report);
          } else {
            logApiReportInstructions();

            logReportDiff(
              relativePath(targetPaths.installationRootDir, reportPath),
              existingReport,
              report,
            );

            logApiReportInstructions();
            throw new Error(`CLI report changed for ${packageDir}`);
          }
        }
      }
    }),
  );
}
