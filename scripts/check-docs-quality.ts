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

import { spawnSync } from 'node:child_process';
import {
  resolve as resolvePath,
  join as joinPath,
  relative as relativePath,
} from 'node:path';
import fs from 'node:fs/promises';
import commandExists from 'command-exists';

const IGNORED_WHEN_LISTING = [
  /^ADOPTERS\.md$/,
  /^OWNERS\.md$/,
  /^.*[/\\]CHANGELOG\.md$/,
  /^.*[/\\]([^\/]+-)?api-report\.md$/,
  /^.*[/\\]knip-report\.md$/,
  /^docs[/\\]releases[/\\].*-changelog\.md$/,
  /^docs[/\\]reference[/\\]/,
  /^README-[a-z]{2}_[A-Z]{2}\.md$/,
];

const IGNORED_WHEN_EXPLICIT = [
  /^ADOPTERS\.md$/,
  /^OWNERS\.md$/,
  /^.*[/\\]CHANGELOG\.md$/, // generated from changesets anyway - THOSE should have been checked earlier
  /^.*[/\\]knip-report\.md$/,
];

const rootDir = resolvePath(import.meta.dirname, '..');

// Manual listing to avoid dependency install for listing files in CI
async function listFiles(dir = ''): Promise<string[]> {
  const files = await fs.readdir(dir || rootDir);
  const paths = await Promise.all(
    files
      .filter(file => file !== 'node_modules')
      .map(async (file): Promise<string[] | string> => {
        const path = joinPath(dir, file);

        if (IGNORED_WHEN_LISTING.some(pattern => pattern.test(path))) {
          return [];
        }
        if ((await fs.stat(path)).isDirectory()) {
          return listFiles(path);
        }
        if (!path.endsWith('.md')) {
          return [];
        }
        return path;
      }),
  );
  return paths.flat();
}

// Proceed with the script only if Vale linter is installed. Limit the friction and surprises
// caused by the script. In CI, we want to ensure vale linter is run.
async function exitIfMissingVale() {
  try {
    await commandExists('vale');
  } catch {
    console.log(
      `Language linter (vale) was not found. Please install vale linter (https://vale.sh/docs/vale-cli/installation/).\n`,
    );
    process.exit(process.env.CI ? 1 : 0);
  }
}

async function runVale(files: string[]): Promise<boolean> {
  const result = spawnSync(
    'vale',
    ['--config', resolvePath(rootDir, '.vale.ini'), ...files],
    {
      stdio: 'inherit',
    },
  );

  if (result.status !== 0) {
    // TODO(Rugvip): This logic was here before but seems a bit odd, could use some verification on windows.
    // If it contains system level error. In this case vale does not exist.
    if (process.platform !== 'win32' || result.error) {
      console.log(`Language linter (vale) generated errors. Please check the errors and review any markdown files that you changed.
  Possibly update .github/vale/config/vocabularies/Backstage/accept.txt to add new valid words.\n`);
    }
    return false;
  }

  return true;
}

interface ValeAlert {
  Severity?: string;
  Span?: [number, number];
  Line: number;
  Message: string;
  Check: string;
}

async function ciCheck(prFilesPath: string) {
  const content = await fs.readFile(prFilesPath, 'utf8');
  const prFiles = content.split('\n').filter(f => f.trim());

  const mdFiles = prFiles
    .filter(f => f.endsWith('.md'))
    .filter(f => !IGNORED_WHEN_LISTING.some(p => p.test(f)));

  if (mdFiles.length === 0) {
    console.log('No documentation files to check.');
    return;
  }

  console.log(`Checking ${mdFiles.length} changed documentation file(s)...`);

  const result = spawnSync(
    'vale',
    [
      '--config',
      resolvePath(rootDir, '.vale.ini'),
      '--output=JSON',
      ...mdFiles,
    ],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 },
  );

  if (result.error) {
    console.error('Failed to run vale:', result.error.message);
    process.exit(1);
  }

  let errorCount = 0;
  let warningCount = 0;

  if (result.stdout && result.stdout.trim()) {
    try {
      const data = JSON.parse(result.stdout) as Record<string, ValeAlert[]>;
      const severityLevels: Record<string, string> = {
        error: 'error',
        warning: 'warning',
        suggestion: 'notice',
      };

      for (const [file, alerts] of Object.entries(data)) {
        if (alerts.length === 0) continue;

        // Emit GitHub Actions annotations
        for (const alert of alerts) {
          const level = severityLevels[alert.Severity ?? ''] ?? 'notice';
          const col = alert.Span ? alert.Span[0] : 1;
          const endCol = alert.Span ? `,endColumn=${alert.Span[1] + 1}` : '';
          console.log(
            `::${level} file=${file},line=${alert.Line},col=${col}${endCol},title=${alert.Check}::${alert.Message}`,
          );
        }

        // Print eslint-style file group, e.g.:
        //   .changeset/my-change.md
        //     9:74      error      Did you really mean 'accessor'?  Vale.Terms
        console.log(`\n${file}`);
        for (const alert of alerts) {
          const level = alert.Severity === 'error' ? 'error' : 'warning';
          const col = alert.Span ? alert.Span[0] : 1;
          const loc = `${alert.Line}:${col}`;
          console.log(
            `  ${loc.padEnd(8)}  ${level.padEnd(9)}  ${alert.Message}  ${
              alert.Check
            }`,
          );
          if (alert.Severity === 'error') {
            errorCount++;
          } else {
            warningCount++;
          }
        }
      }
    } catch {
      console.error('Failed to parse vale output:');
      console.error(result.stdout);
      process.exit(1);
    }
  }

  if (result.stderr && result.stderr.trim()) {
    console.error(result.stderr);
  }

  const issueCount = errorCount + warningCount;
  if (issueCount > 0) {
    const parts: string[] = [];
    if (errorCount > 0) {
      parts.push(`${errorCount} error${errorCount !== 1 ? 's' : ''}`);
    }
    if (warningCount > 0) {
      parts.push(`${warningCount} warning${warningCount !== 1 ? 's' : ''}`);
    }
    console.log(
      `\n✖ ${issueCount} problem${issueCount !== 1 ? 's' : ''} (${parts.join(
        ', ',
      )})`,
    );
  }

  if (result.status !== 0) {
    process.exit(1);
  }
}

async function main() {
  if (process.argv.includes('--ci')) {
    const idx = process.argv.indexOf('--ci');
    const prFilesPath = process.argv[idx + 1];
    if (!prFilesPath) {
      console.error('Usage: check-docs-quality.ts --ci <pr-files-list.txt>');
      process.exit(1);
    }
    await ciCheck(prFilesPath);
    return;
  }

  if (process.argv.includes('--ci-args')) {
    const files = await listFiles();

    process.stdout.write(
      // Workaround for not being able to pass arguments to the vale action
      JSON.stringify([...files]),
    );
    return;
  }

  await exitIfMissingVale();

  const absolutePaths = process.argv
    .slice(2)
    .filter(path => !path.startsWith('-'));
  const relativePaths = absolutePaths
    .map(path => relativePath(rootDir, path))
    .filter(path => !IGNORED_WHEN_EXPLICIT.some(pattern => pattern.test(path)));

  // When run from lint-staged, only the staged files are checked. If all of
  // them are ignored there is nothing to do, so don't fall back to checking
  // every file in the repository.
  if (process.argv.includes('--lint-staged') && relativePaths.length === 0) {
    console.log('No staged documentation files to check.');
    return;
  }

  const success = await runVale(
    relativePaths.length === 0 ? await listFiles() : relativePaths,
  );
  if (!success) {
    process.exit(2);
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
