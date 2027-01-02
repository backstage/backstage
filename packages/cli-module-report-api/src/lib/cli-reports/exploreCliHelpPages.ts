/*
 * Copyright 2026 The Backstage Authors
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

import type pLimit from 'p-limit';
import type { CliHelpPage } from './types';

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
      } else if (!sectionName?.startsWith('for more info')) {
        // The "For more info" section of cac lists help commands, for
        // example in the help of Vitest, and is not part of the report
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

export async function exploreCliHelpPages(
  run: (...args: string[]) => Promise<string>,
  limit?: ReturnType<typeof pLimit>,
): Promise<CliHelpPage[]> {
  const helpPages = new Array<CliHelpPage>();

  async function exploreHelpPage(...path: string[]) {
    const content = limit
      ? await limit(() => run(...path, '--help'))
      : await run(...path, '--help');
    const parsed = parseHelpPage(content);
    helpPages.push({ path, ...parsed });

    const commands = parsed.commands
      .map(command => command.split(/[|\s]/)[0])
      // A default command is listed by its arguments, e.g. "[...filters]",
      // and has the same help page as its parent
      .filter(command => command !== 'help' && !/^[[<]/.test(command));

    if (limit) {
      await Promise.all(
        commands.map(command => exploreHelpPage(...path, command)),
      );
    } else {
      // The worker shares process.argv and stdio across calls to runCli.
      for (const command of commands) {
        await exploreHelpPage(...path, command);
      }
    }
  }

  await exploreHelpPage();

  helpPages.sort((a, b) =>
    a.path.join(' ').localeCompare(b.path.join(' '), 'en'),
  );

  return helpPages;
}
