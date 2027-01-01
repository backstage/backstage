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

import { ForwardedError, NotFoundError } from '@backstage/errors';
import {
  run,
  runOutput,
  RunOptions,
  SignalError,
  targetPaths,
} from '@backstage/cli-common';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';
import semver from 'semver';
import { Document, isMap, isScalar, parseDocument, Scalar, visit } from 'yaml';
import {
  PackageInfo,
  PackageManager,
  PackageManagerInstallOptions,
  ParseLockfileOptions,
} from '../PackageManager';
import { PackageManagerLockfile } from '../PackageManagerLockfile';
import { PnpmLockfile } from './PnpmLockfile';

// pnpm records the version that package.json pins in the lockfile on every
// command, so commands that only read information would otherwise create or
// change the lockfile of the project
const READ_ONLY_ENV = { pnpm_config_lockfile: 'false' };

// The pnpm versions that the CLI supports. pnpm 12.7 is the first release that
// links workspace packages into the root node_modules under the hoisted node
// linker, and 11.28 has the same change.
const SUPPORTED_PNPM_VERSIONS = '^11.28.0 || >=12.7.0';

// Keeps the formatting that pnpm writes as far as possible
const STRINGIFY_OPTIONS = {
  lineWidth: 0,
  flowCollectionPadding: false,
  singleQuote: true,
};

/**
 * Options for {@link Pnpm.create}.
 *
 * @alpha
 */
export type PnpmCreateOptions = {
  /**
   * The root of the workspace that the instance is bound to. Defaults to the
   * workspace root of the current working directory.
   */
  workspaceRootDir?: string;
};

/**
 * The {@link PackageManager} implementation for pnpm.
 *
 * @remarks
 *
 * pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required.
 * The version is checked the first time a method runs pnpm, which then fails
 * with an error that names the supported versions for another version.
 * Creating an instance does not run pnpm, so that the lockfile and the
 * catalogs can be read where pnpm is not available, such as in the sandbox of
 * a build system.
 *
 * @alpha
 */
export class Pnpm implements PackageManager {
  /**
   * Creates an instance bound to a workspace root, which uses the version of
   * pnpm that runs in that directory.
   */
  static async create(options?: PnpmCreateOptions): Promise<Pnpm> {
    return new Pnpm(
      resolvePath(options?.workspaceRootDir ?? targetPaths.workspaceRootDir),
    );
  }

  private constructor(private readonly workspaceRootDir: string) {}

  /** {@inheritDoc PackageManager.name} */
  name() {
    return 'pnpm';
  }

  /**
   * Runs `pnpm --version` in the workspace root. This works for any version
   * of pnpm, including versions that are not supported.
   */
  async version() {
    return detectPnpmVersion(this.workspaceRootDir);
  }

  /** {@inheritDoc PackageManager.lockfileName} */
  lockfileName(): string {
    return 'pnpm-lock.yaml';
  }

  /**
   * Runs `pnpm install` in the workspace root. An immutable install uses
   * `--frozen-lockfile`, and a mutable one `--no-frozen-lockfile`, since pnpm
   * enables frozen installs by default in CI.
   */
  async install(options?: PackageManagerInstallOptions) {
    const { immutable, offline, env, onStdout, onStderr } = options ?? {};

    const args = ['install'];
    if (immutable === true) {
      args.push('--frozen-lockfile');
    } else if (immutable === false) {
      args.push('--no-frozen-lockfile');
    }
    if (offline) {
      args.push('--offline');
    }

    await this.run(args, {
      env: {
        // We filter out all of the npm_* environment variables that are added when
        // executing through a package manager. This works around an issue where these
        // variables incorrectly override local config in the project directory.
        ...Object.fromEntries(
          Object.entries(process.env).map(([name, value]) =>
            name.startsWith('npm_') ? [name, undefined] : [name, value],
          ),
        ),
        ...env,
      },
      onStdout,
      onStderr,
    });
  }

  /** {@inheritDoc PackageManager.run} */
  async run(args: string[], options?: RunOptions) {
    await this.checkVersion();
    await run(['pnpm', ...args], {
      ...options,
      cwd: options?.cwd ?? this.workspaceRootDir,
    }).waitForExit();
  }

  /** Runs `pnpm run <script> [args]`. */
  async runScript(script: string, args: string[] = [], options?: RunOptions) {
    await this.run(['run', script, ...args], options);
  }

  /**
   * Runs `pnpm --filter <workspace> --fail-if-no-match run <script> [args]`,
   * which fails like Yarn does when no workspace package has that name.
   */
  async runWorkspaceScript(
    workspace: string,
    script: string,
    args: string[] = [],
    options?: RunOptions,
  ) {
    await this.run(
      ['--filter', workspace, '--fail-if-no-match', 'run', script, ...args],
      options,
    );
  }

  /** Runs `pnpm pack --out <output>` in the package directory. */
  async pack(output: string, packageDir: string, options?: RunOptions) {
    await this.run(['pack', '--out', output], {
      ...options,
      cwd: packageDir,
    });
  }

  /**
   * Fetches package information using `pnpm view`. A NotFoundError is thrown
   * when the package does not exist in the registry.
   */
  async fetchPackageInfo(name: string): Promise<PackageInfo> {
    await this.checkVersion();
    let output: string;
    try {
      output = await runOutput(['pnpm', 'view', name, '--json'], {
        cwd: this.workspaceRootDir,
        env: READ_ONLY_ENV,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        // Output from before a signal doesn't say why the command ended
        !(error instanceof SignalError) &&
        'stdout' in error &&
        typeof error.stdout === 'string' &&
        /ERR_PNPM_FETCH_404|E404/.test(error.stdout)
      ) {
        throw new NotFoundError(
          `No package information found for package ${name}`,
        );
      }

      throw error;
    }

    if (!output) {
      throw new NotFoundError(
        `No package information found for package ${name}`,
      );
    }

    const info = JSON.parse(output) as PackageInfo & {
      error?: { code?: string; message?: string };
    };
    if (info.error) {
      if (info.error.code === 'ERR_PNPM_FETCH_404') {
        throw new NotFoundError(
          `No package information found for package ${name}`,
        );
      }
      throw new Error(
        `Failed to fetch package information for ${name}, ${
          info.error.message ?? info.error.code
        }`,
      );
    }

    return {
      name: info.name,
      'dist-tags': info['dist-tags'],
      versions: info.versions,
      time: info.time,
    };
  }

  /**
   * Loads the `pnpm-lock.yaml` file in the workspace root. The names of the
   * workspace packages are read from the same workspace.
   */
  async loadLockfile(): Promise<PackageManagerLockfile> {
    return PnpmLockfile.load(
      resolvePath(this.workspaceRootDir, this.lockfileName()),
      {
        readWorkspacePackageJsons: dirs =>
          Promise.all(
            dirs.map(dir =>
              fs
                .readJson(
                  resolvePath(this.workspaceRootDir, dir, 'package.json'),
                )
                .catch(() => undefined),
            ),
          ),
      },
    );
  }

  /**
   * Parses the given `pnpm-lock.yaml` contents. The workspace packages are
   * only named when `options.readWorkspacePackageJsons` is given.
   */
  async parseLockfile(
    contents: string,
    options?: ParseLockfileOptions,
  ): Promise<PackageManagerLockfile> {
    return PnpmLockfile.parse(contents, options);
  }

  /**
   * Always `false`, since the 'backstage:^' version protocol is only
   * available through the Backstage Yarn plugin.
   */
  async supportsBackstageVersionProtocol(): Promise<boolean> {
    return false;
  }

  /**
   * Reads the catalogs from `pnpm-workspace.yaml` in the workspace root. The
   * `catalog` field is the `default` catalog.
   */
  async readCatalogs(): Promise<Record<string, Record<string, string>>> {
    const { doc } = (await this.readWorkspaceDocument()) ?? {};
    const data = (doc?.toJS() ?? {}) as {
      catalog?: Record<string, string> | { entries: Record<string, string> };
      catalogs?: Record<string, Record<string, string>>;
    };
    // Newer pnpm versions also accept the entries in an `entries` field, next
    // to the options for them
    const entries = data.catalog?.entries;
    const catalog = (
      entries && typeof entries === 'object' ? entries : data.catalog
    ) as Record<string, string> | undefined;
    return {
      ...(catalog ? { default: catalog } : {}),
      ...data.catalogs,
    };
  }

  /**
   * Reads the `overrides` of `pnpm-workspace.yaml` in the workspace root,
   * which is the only place that pnpm reads them from.
   */
  async readOverrides(): Promise<Record<string, string>> {
    const { doc } = (await this.readWorkspaceDocument()) ?? {};
    const data = (doc?.toJS() ?? {}) as { overrides?: Record<string, unknown> };
    // Newer pnpm versions also accept the overrides in a `rules` field, next
    // to the options for them
    const rules = data.overrides?.rules;
    const overrides =
      rules && typeof rules === 'object' ? rules : data.overrides;
    return Object.fromEntries(
      Object.entries(overrides ?? {}).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string',
      ),
    );
  }

  /**
   * Sets dependency versions in catalogs in `pnpm-workspace.yaml`, which is
   * written once for all catalogs. Single-line versions are changed in place.
   * Adding entries or updating block scalars preserves comments but may
   * change the formatting of the file.
   */
  async updateCatalogs(
    updates: Record<string, Record<string, string>>,
  ): Promise<void> {
    const { content, doc } = (await this.readWorkspaceDocument()) ?? {};

    // Existing versions are replaced in the text, keeping their quotes, and
    // from the end of the file so that the earlier offsets stay valid
    const replacements = new Array<{
      start: number;
      end: number;
      text: string;
    }>();
    const documentUpdates = new Array<{ path: string[]; version: string }>();
    for (const [name, versions] of Object.entries(updates)) {
      let path: string[] | undefined;
      if (name === 'default' && doc?.has('catalog')) {
        path = isMap(doc.getIn(['catalog', 'entries']))
          ? ['catalog', 'entries']
          : ['catalog'];
      } else if (doc?.hasIn(['catalogs', name])) {
        path = ['catalogs', name];
      }
      if (content === undefined || !doc || !path) {
        throw new Error(
          `The catalog '${name}' does not exist in pnpm-workspace.yaml`,
        );
      }

      for (const [dependency, version] of Object.entries(versions)) {
        const node = doc.getIn([...path, dependency], true);
        if (
          isScalar(node) &&
          node.range &&
          // An entry without a value has no text to replace
          node.source &&
          node.type !== Scalar.BLOCK_LITERAL &&
          node.type !== Scalar.BLOCK_FOLDED
        ) {
          const scalar = new Scalar(version);
          scalar.type = node.type;
          replacements.push({
            start: node.range[0],
            end: node.range[1],
            text: new Document(scalar).toString(STRINGIFY_OPTIONS).trimEnd(),
          });
        } else {
          documentUpdates.push({ path: [...path, dependency], version });
        }
      }
    }
    if (
      content === undefined ||
      (!replacements.length && !documentUpdates.length)
    ) {
      return;
    }

    let updated = content;
    for (const { start, end, text } of replacements.sort(
      (a, b) => b.start - a.start,
    )) {
      updated = updated.slice(0, start) + text + updated.slice(end);
    }

    // Empty entries and block scalars need the surrounding indentation and line breaks.
    if (documentUpdates.length > 0) {
      const updatedDoc = parseDocument(updated);
      for (const { path, version } of documentUpdates) {
        updatedDoc.setIn(path, version);
      }
      // The existing entries keep their quotes, and the new ones get double
      // quotes when the file has no single-quoted strings but double-quoted
      // ones
      let singleQuoted = 0;
      let doubleQuoted = 0;
      visit(updatedDoc, {
        Scalar(_key, node) {
          if (node.type === Scalar.QUOTE_SINGLE) {
            singleQuoted += 1;
          } else if (node.type === Scalar.QUOTE_DOUBLE) {
            doubleQuoted += 1;
          }
        },
      });
      updated = updatedDoc.toString({
        ...STRINGIFY_OPTIONS,
        singleQuote: singleQuoted > 0 || doubleQuoted === 0,
      });
    }

    await fs.writeFile(this.workspaceFilePath(), updated);
  }

  /** {@inheritDoc PackageManager.getCommandHint} */
  getCommandHint(args: string[]): string {
    return ['pnpm', ...args].join(' ');
  }

  /**
   * Returns `pnpm`. The version is left out, since it is only known after
   * pnpm has run.
   */
  toString(): string {
    return this.name();
  }

  private async checkVersion() {
    const version = await this.version();
    if (
      !semver.satisfies(version, SUPPORTED_PNPM_VERSIONS, {
        includePrerelease: true,
      })
    ) {
      throw new Error(
        `pnpm ${version} is not supported, use pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later`,
      );
    }
  }

  private workspaceFilePath() {
    return resolvePath(this.workspaceRootDir, 'pnpm-workspace.yaml');
  }

  private async readWorkspaceDocument() {
    let content: string;
    try {
      content = await fs.readFile(this.workspaceFilePath(), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return undefined;
      }
      throw error;
    }
    const doc = parseDocument(content);
    if (doc.errors.length > 0) {
      throw new Error(
        `Failed to parse pnpm-workspace.yaml, ${doc.errors[0].message}`,
      );
    }
    return { content, doc };
  }
}

const versions = new Map<string, Promise<string>>();

function detectPnpmVersion(dir: string): Promise<string> {
  if (versions.has(dir)) {
    return versions.get(dir)!;
  }

  const promise = Promise.resolve().then(async () => {
    try {
      const stdout = await runOutput(['pnpm', '--version'], {
        cwd: dir,
        env: READ_ONLY_ENV,
      });
      const version = stdout.trim();
      if (!semver.valid(version)) {
        throw new Error(`Unexpected output from 'pnpm --version': ${stdout}`);
      }
      return version;
    } catch (error) {
      // Keeps the signal that ended the check, like the errors of commands
      const signal = (error as { signal?: string } | undefined)?.signal;
      throw Object.assign(
        new ForwardedError('Failed to determine pnpm version', error),
        signal ? { signal } : {},
      );
    }
  });

  versions.set(dir, promise);
  // A failed version check is not cached, so that the next attempt runs again
  promise.catch(() => {
    versions.delete(dir);
  });
  return promise;
}
