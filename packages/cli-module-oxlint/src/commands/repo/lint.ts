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

import { cli } from 'cleye';
import { InputError } from '@backstage/errors';
import { targetPaths } from '@backstage/cli-common';
import {
  PackageGraph,
  lintCommandFlags,
  validateMaxWarnings,
} from '@backstage/cli-node';
import type { CliCommandContext } from '@backstage/cli-node';
import {
  assertUniformSelection,
  resolveLintOptions,
} from '../../lib/lintTargets';
import type { LintOptions } from '../../lib/lintTargets';
import { lintDirs } from '../../lib/runLintGroups';

/** Flags of the ESLint repo lint that this command does not support */
// The flag surface of the ESLint repo lint that this command replaces.
// Keep in sync with the repo lint registration in @backstage/cli-module-lint;
// deliberately no cross-package dependency, drift shows in the cli-report
const ESLINT_REPO_LINT_FLAGS = new Set([
  '--since',
  '--format',
  '--output-file',
  '--success-cache',
  '--success-cache-dir',
]);

/** Flags that take their value as the next argument, from the shared table */
const VALUE_FLAGS = new Set(
  Object.entries(lintCommandFlags)
    .filter(([, flag]) => flag.type !== Boolean)
    .map(
      ([name]) =>
        `--${name.replace(/[A-Z]/g, c => `-${c.toLocaleLowerCase('en-US')}`)}`,
    ),
);

export default async ({ args, info }: CliCommandContext) => {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const name = arg.includes('=') ? arg.slice(0, arg.indexOf('=')) : arg;
    if (ESLINT_REPO_LINT_FLAGS.has(name)) {
      throw new InputError(
        `"${name}" is not supported when "${info.name}" runs Oxlint. Use "backstage-cli repo run lint" for the ESLint-based lint and its flags.`,
      );
    }
    // Only a separate value token is skipped; `--max-warnings=5` is one
    if (VALUE_FLAGS.has(name) && !arg.includes('=')) {
      i++;
      continue;
    }
    if (!arg.startsWith('-')) {
      throw new InputError(
        `"${info.name}" lints the whole repository and does not take directory arguments. Lint directories of a single package with "backstage-cli package lint" instead.`,
      );
    }
  }

  // Validated before the parser, so a value like "many" or a flag eaten as
  // a value fails with a clear error instead of an opaque parse failure
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--max-warnings') {
      validateMaxWarnings(args[i + 1]);
      i++;
    } else if (args[i]?.startsWith('--max-warnings=')) {
      validateMaxWarnings(args[i].slice('--max-warnings='.length));
    }
  }

  const { flags } = cli(
    {
      help: { ...info, usage: `${info.usage} [options]` },
      booleanFlagNegation: true,
      // The surface is documented as strict: an unknown flag is a parse
      // error, not a silently ignored one
      strictFlags: true,
      flags: {
        ...lintCommandFlags,
      },
    },
    undefined,
    args,
  );

  const packages = await PackageGraph.listTargetPackages();
  // Package directories are passed to Oxlint relative to the repository
  // root, so that they work as command line arguments on every platform
  const dirs = packages.map(pkg => targetPaths.relativeRoot(pkg.dir));
  const targets = await resolveLintOptions(dirs);
  // A tri-state view of the same partition, for the uniformity check:
  // loaded options, load errors, and undefined for a missing config
  const lintOptions = new Map<
    string,
    Parameters<
      typeof assertUniformSelection
    >[0]['packages'][number]['lintOptions']
  >();
  for (const [dir, options] of targets.resolved) {
    lintOptions.set(dir, options);
  }
  for (const entry of targets.errors) {
    lintOptions.set(entry.dir, entry.error);
  }

  // Every package that has a lint script or an Oxlint configuration is in
  // scope; the rest is not linted by any repo command either
  const selection = packages
    .map((pkg, index) => ({
      dir: dirs[index],
      lintOptions: lintOptions.get(dirs[index]),
      lintScript: pkg.packageJson.scripts?.lint,
      name: pkg.packageJson.name,
    }))
    // A package whose config exists but fails to load stays in the
    // selection even without a lint script, so that it is reported
    .filter(
      pkg => pkg.lintScript !== undefined || pkg.lintOptions !== undefined,
    );

  if (selection.length === 0) {
    process.stdout.write(
      'No packages with a "lint" script or an Oxlint configuration\n',
    );
    return;
  }

  assertUniformSelection({ packages: selection });

  // The lint options were resolved once above and are reused, so each
  // package's config is loaded a single time per run. Only the flags the
  // run received are passed on, without the unset ones.
  const runLintOptions: LintOptions = {
    ...(flags.fix ? { fix: true } : {}),
    ...(flags.fixSuggestions ? { fixSuggestions: true } : {}),
    ...(flags.fixDangerously ? { fixDangerously: true } : {}),
    ...(flags.maxWarnings !== undefined
      ? { maxWarnings: flags.maxWarnings }
      : {}),
  };
  const { declined, error } = await lintDirs({
    command: 'repo lint',
    dirs: selection.map(pkg => pkg.dir),
    lintOptions: runLintOptions,
    resolved: targets,
  });
  if (declined.length > 0) {
    // The uniformity check above accepted these, so a decline here means
    // the run would silently skip them
    throw new InputError(
      `Packages were not linted by the root-level run: ${declined
        .map(entry => `${entry.dir} (${entry.reason})`)
        .join(', ')}`,
    );
  }
  if (error) {
    // The batched process already streamed its findings; the declined
    // check above came first, so nothing was silently skipped
    throw error;
  }
};
