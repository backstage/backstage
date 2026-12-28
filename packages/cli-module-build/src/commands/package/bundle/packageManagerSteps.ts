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

import { run, runOutput, RunOnOutput } from '@backstage/cli-common';
import { PackageManager, Pnpm, Yarn } from '@backstage/cli-node/alpha';
import chalk from 'chalk';
import fs from 'fs-extra';
import {
  isAbsolute,
  join as joinPath,
  resolve as resolvePath,
} from 'node:path';
import {
  Document,
  isMap,
  parse as parseYaml,
  parseAllDocuments,
  stringify as stringifyYaml,
} from 'yaml';
import { copyPnpmWorkspaceFiles } from '../../../lib/pnpmWorkspaceFiles';
import { createStepLogger, showLogOnError } from './stepLogger';

type StepLogger = ReturnType<typeof createStepLogger>;

/**
 * The steps of the bundle command that depend on the package manager of the
 * source project. The bundle is a project of its own, and each package
 * manager has its own way of turning the bundle directory into a project
 * root, carrying over dependency overrides, and pruning and installing the
 * lockfile.
 */
export interface BundlePackageManagerSteps {
  /** The lockfile that is seeded into the bundle. */
  lockfileName: string;

  /**
   * Establishes the bundle directory as its own project root, so that the
   * seeded lockfile is the one the package manager reads and writes even when
   * the output directory is inside another monorepo.
   */
  prepareBundleDir(options: {
    targetDir: string;
    rootDir: string;
    rootPkg: Record<string, any>;
  }): Promise<void>;

  /**
   * Reads the dependency overrides of the source project, which are merged
   * into the overrides of the bundle.
   */
  readRootOverrides(options: {
    rootDir: string;
    rootPkg: Record<string, any>;
  }): Promise<Record<string, string> | undefined>;

  /**
   * Stores the merged overrides of the bundle where the package manager reads
   * them. On entry they are in the `resolutions` field of `targetPkg`, which
   * is written to the bundle `package.json` afterwards. May also add other
   * fields to `targetPkg` that the package manager needs in the bundle, and
   * write the project files of the bundle, such as the `pnpm-workspace.yaml`
   * of a pnpm bundle together with the patch files and pnpmfiles it points
   * at. This finishes the project setup that `prepareBundleDir` starts, so it
   * must run, also without overrides, before the package manager first runs
   * in the bundle. Rejects when the bundle can't reproduce the dependency
   * resolution of the project, for example when a patch file is missing.
   */
  writeOverrides(options: {
    targetDir: string;
    rootDir: string;
    rootPkg: Record<string, any>;
    targetPkg: Record<string, unknown>;
  }): Promise<void>;

  /**
   * Prunes the seeded lockfile of the bundle down to the entries that its
   * `package.json` still needs, without network access.
   */
  pruneLockfile(options: {
    targetDir: string;
    rootDir: string;
    /**
     * The directory of the plugin relative to the directory of the seeded
     * lockfile, with forward slashes, or `.` when it is the same directory.
     */
    pluginImporter: string;
    verbose: boolean;
  }): Promise<void>;

  /**
   * Installs the dependencies of the bundle from the pruned lockfile into a
   * private `node_modules`, without modifying the lockfile.
   */
  installDependencies(options: {
    targetDir: string;
    rootDir: string;
    verbose: boolean;
  }): Promise<void>;

  /** Removes files that the install left behind outside of `node_modules`. */
  cleanupAfterInstall(targetDir: string): Promise<void>;
}

/**
 * Captures the output of a step in a log file that is shown on failure and
 * removed on success.
 */
async function runLoggedStep(
  logFilePath: string,
  verbose: boolean,
  prefix: string,
  step: (log: StepLogger) => Promise<void>,
): Promise<void> {
  const log = createStepLogger(logFilePath, verbose, prefix);
  try {
    await step(log);
  } catch (err) {
    await log.close();
    await showLogOnError(log.path, verbose);
    throw err;
  }
  await log.close();
  await fs.remove(log.path);
}

// ── Yarn ─────────────────────────────────────────────────────────────────

const yarnSteps: BundlePackageManagerSteps = {
  lockfileName: 'yarn.lock',

  async prepareBundleDir({ targetDir, rootDir, rootPkg }) {
    const yarnrcLines = ['nodeLinker: node-modules'];
    try {
      // Include yarnPath so the same Yarn version that created the lockfile
      // is used for pruning/installing -- lockfile formats differ across
      // major Yarn versions (e.g. ~builtin vs optional!builtin patches).
      const resolved = await runOutput(['yarn', 'config', 'get', 'yarnPath'], {
        cwd: rootDir,
      });
      const yarnPathSentinels = new Set(['undefined', 'null']);
      if (resolved && !yarnPathSentinels.has(resolved)) {
        yarnrcLines.push(`yarnPath: ${resolved}`);
      }
    } catch {
      // yarnPath not configured — check if corepack manages the version instead
      if (!rootPkg.packageManager) {
        console.warn(
          chalk.yellow(
            'No yarnPath configured and no packageManager field found. ' +
              'The Yarn version in PATH will be used for lockfile operations.',
          ),
        );
      }
    }

    await fs.writeFile(
      joinPath(targetDir, '.yarnrc.yml'),
      `${yarnrcLines.join('\n')}\n`,
    );
  },

  async readRootOverrides({ rootPkg }) {
    return rootPkg?.resolutions;
  },

  async writeOverrides() {
    // Yarn reads the merged overrides from the `resolutions` field of the
    // bundle package.json, where they already are.
  },

  async pruneLockfile({ targetDir, rootDir, verbose }) {
    const sourceCacheFolder = await runOutput(
      ['yarn', 'config', 'get', 'cacheFolder'],
      { cwd: rootDir },
    );

    await runLoggedStep(
      joinPath(targetDir, 'lockfile-prune.log'),
      verbose,
      '[lockfile-prune] ',
      async pruneLog => {
        await run(
          ['yarn', 'install', '--no-immutable', '--mode', 'update-lockfile'],
          {
            cwd: targetDir,
            env: {
              YARN_ENABLE_GLOBAL_CACHE: 'false',
              YARN_ENABLE_NETWORK: '0',
              YARN_ENABLE_MIRROR: 'false',
              YARN_CACHE_FOLDER: sourceCacheFolder,
            },
            onStdout: pruneLog.logRunOutput('out'),
            onStderr: pruneLog.logRunOutput('err'),
          },
        ).waitForExit();
      },
    );
  },

  async installDependencies({ targetDir, verbose }) {
    const yarn = await Yarn.create({ workspaceRootDir: targetDir });
    await runLoggedStep(
      joinPath(targetDir, 'yarn-install.log'),
      verbose,
      '[yarn-install] ',
      async installLog => {
        await yarn.install({
          immutable: true,
          onStdout: installLog.logRunOutput('out'),
          onStderr: installLog.logRunOutput('err'),
        });
      },
    );
  },

  async cleanupAfterInstall(targetDir) {
    // Clean up .yarn directory created during install
    const yarnDir = joinPath(targetDir, '.yarn');
    if (await fs.pathExists(yarnDir)) {
      await fs.remove(yarnDir);
    }
  },
};

// ── pnpm ─────────────────────────────────────────────────────────────────

/**
 * Settings of the source `pnpm-workspace.yaml` that the bundle copies.
 *
 * The first group makes the offline steps work. The offline steps rely on the
 * metadata cache that the install in the source project filled, which is
 * kept per registry, and `minimumReleaseAge` and `resolutionMode` select
 * between separate metadata caches. `allowBuilds`, `permissions`,
 * `dangerouslyAllowAllBuilds`, and `strictDepBuilds` build the same native
 * dependencies as the source project. `pmOnFail` decides what pnpm does when it isn't the version that
 * the bundle `package.json` pins, which offline environments often set to
 * keep pnpm from downloading that version.
 *
 * The second group changes what the lockfile resolves to. pnpm records these
 * in the lockfile and re-resolves the seeded one when they do not match, which
 * it does without an error, so a bundle built without them is quietly wrong.
 */
const PNPM_SETTINGS_TO_COPY = [
  'registry',
  'registries',
  'namedRegistries',
  'minimumReleaseAge',
  'minimumReleaseAgeExclude',
  'resolutionMode',
  'allowBuilds',
  'permissions',
  'dangerouslyAllowAllBuilds',
  'strictDepBuilds',
  'pmOnFail',
  'packageExtensions',
  'peerDependencyRules',
  'ignoredOptionalDependencies',
  'supportedArchitectures',
  'autoInstallPeers',
  'excludeLinksFromLockfile',
  'dedupePeerDependents',
  'dedupePeers',
  'peersSuffixMaxLength',
  'injectWorkspacePackages',
  'catalog',
  'catalogs',
];

// Settings with registry URLs, which may hold credentials
const PNPM_REGISTRY_SETTINGS = new Set([
  'registry',
  'registries',
  'namedRegistries',
]);

/** Settings that the bundle sets itself, or handles separately. */
const PNPM_SETTINGS_SET_BY_BUNDLE = new Set([
  // The bundle is a single package, not the workspace of the source project
  'packages',
  // The bundle always uses the flat layout that Yarn produces
  'nodeLinker',
  // Merged with the resolutions of the plugin and written from those
  'overrides',
  // Copied together with the files they point at
  'patchedDependencies',
  'pnpmfile',
  // Set when there are patches, since a patch may be for another package
  'allowUnusedPatches',
  // Passed to the offline steps rather than written into the bundle, since
  // they are paths on the machine that builds it
  'storeDir',
  'cacheDir',
]);

/**
 * Settings that cannot change what the bundle installs. They describe the
 * workspace layout of the source project, which the bundle does not have, or
 * they only affect how the package manager is used during development. The
 * hoisting patterns are in this group because the bundle picks its own linker.
 */
const PNPM_SETTINGS_WITHOUT_EFFECT_ON_BUNDLE = new Set([
  'hoist',
  'hoistPattern',
  'hoistWorkspacePackages',
  'publicHoistPattern',
  'shamefullyHoist',
  'modulesDir',
  'virtualStoreDir',
  'virtualStoreDirMaxLength',
  // The global virtual store, under its pnpm 11 and 12 name and its name
  // since pnpm 12.30. The bundle's hoisted linker doesn't use it.
  'enableGlobalVirtualStore',
  'virtualStoreType',
  'sharedWorkspaceLockfile',
  'linkWorkspacePackages',
  'preferWorkspacePackages',
  'saveWorkspaceProtocol',
  'ignoreWorkspaceRootCheck',
  'recursiveInstall',
  'strictPeerDependencies',
  'enablePrePostScripts',
  'verifyDepsBeforeRun',
  'managePackageManagerVersions',
  'updateNotifier',
]);

// Lines of an .npmrc file that pick the registry of all or of scoped packages
const NPMRC_REGISTRY_PATTERN = /^\s*(@[^\s:=]+:)?registry\s*=/;

// A `${VAR}` placeholder, which pnpm doesn't expand in the registry settings
// of a project
const ENV_PLACEHOLDER_PATTERN = /\$\{[^}]*\}/;

/**
 * Removes what may be a credential from a registry URL: the user and the
 * password, and the query string, which some registries take a token in.
 * pnpm keeps its metadata cache of a registry by the rest of the URL, so the
 * offline steps still find it. The path is kept, since it is part of the
 * registry.
 *
 * Returns undefined for a URL with a `${VAR}` placeholder. pnpm doesn't expand
 * those in project settings, and either ignores the setting or fails, and the
 * URL without its credentials and placeholders would point the bundle at a
 * registry that the source didn't use. Also returns undefined for a URL that
 * can't be parsed, which pnpm can't use either, and whose credentials can't
 * be found safely, and for a URL with a control character, such as a line
 * break from an escape in a quoted `.npmrc` value, which would add a line to
 * the `.npmrc` of the bundle.
 */
function stripCredentialsFromUrl(url: string): string | undefined {
  if (ENV_PLACEHOLDER_PATTERN.test(url) || hasControlCharacter(url)) {
    return undefined;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (!parsed.username && !parsed.password && !parsed.search && !parsed.hash) {
    return url;
  }
  parsed.username = '';
  parsed.password = '';
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}

/**
 * Reads the value of an `.npmrc` setting like pnpm does: a value in quotes
 * is unquoted, and other values end at a `#` or `;` comment that isn't
 * escaped with a backslash.
 */
function readNpmrcValue(rawValue: string): string {
  let value = rawValue.trim();
  const quote = value.charAt(0);
  if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
    if (quote === "'") {
      value = value.slice(1, -1);
    }
    try {
      return String(JSON.parse(value));
    } catch {
      return value;
    }
  }
  let unescaped = '';
  let escaped = false;
  for (const char of value) {
    if (escaped) {
      unescaped += '\\;#'.includes(char) ? char : `\\${char}`;
      escaped = false;
    } else if (char === ';' || char === '#') {
      break;
    } else if (char === '\\') {
      escaped = true;
    } else {
      unescaped += char;
    }
  }
  return (escaped ? `${unescaped}\\` : unescaped).trim();
}

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

// Removes the credentials from the URLs in a registry setting, and leaves out
// the URLs that pnpm can't use. A registry is either listed with its URL as the
// value, for example by scope, or declared with its URL as the key and its
// settings as the value, which are kept as they are.
function stripUrlCredentials(value: unknown): unknown {
  if (typeof value === 'string') {
    return stripCredentialsFromUrl(value);
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.fromEntries(
      Object.entries(value).flatMap(([key, entry]) => {
        if (typeof entry === 'string') {
          const url = stripCredentialsFromUrl(entry);
          return url === undefined ? [] : [[key, url]];
        }
        const url = stripCredentialsFromUrl(key);
        return url === undefined ? [] : [[url, entry]];
      }),
    );
  }
  return value;
}

async function readPnpmWorkspaceConfig(
  rootDir: string,
): Promise<Record<string, unknown>> {
  const configPath = joinPath(rootDir, 'pnpm-workspace.yaml');
  if (!(await fs.pathExists(configPath))) {
    return {};
  }
  const parsed = parseYaml(await fs.readFile(configPath, 'utf8'));
  return parsed && typeof parsed === 'object' ? parsed : {};
}

/**
 * Reads a setting that newer pnpm versions also accept in a grouped form,
 * where the entries are in a field next to the options for them.
 */
function readGroupedSetting(
  setting: unknown,
  field: string,
): Record<string, unknown> | undefined {
  const entries = setting as Record<string, unknown> | null | undefined;
  const grouped = entries?.[field];
  return grouped && typeof grouped === 'object'
    ? (grouped as Record<string, unknown>)
    : entries ?? undefined;
}

/**
 * Replaces the catalog ranges of an embedded package with the ranges in the
 * catalogs of the source project. pnpm only resolves catalog ranges in the
 * projects of a workspace, and the embedded packages are directory
 * dependencies of the bundle, so a catalog range there would fail the
 * install. They keep these ranges since the dist workspace that they come
 * from is installed with the lockfile of the project.
 */
async function resolveEmbeddedCatalogRanges(
  packageJsonPath: string,
  rootConfig: Record<string, unknown>,
): Promise<void> {
  const packageJson = await fs.readJson(packageJsonPath);
  const catalogs = (rootConfig.catalogs ?? {}) as Record<
    string,
    Record<string, unknown> | undefined
  >;
  const defaultCatalog = readGroupedSetting(rootConfig.catalog, 'entries');
  let changed = false;
  for (const field of [
    'dependencies',
    'optionalDependencies',
    'peerDependencies',
  ]) {
    const ranges = packageJson[field] as Record<string, unknown> | undefined;
    for (const [name, range] of Object.entries(ranges ?? {})) {
      if (typeof range !== 'string' || !range.startsWith('catalog:')) {
        continue;
      }
      // Like pnpm, the name is trimmed, and an empty name is the default
      const catalogName = range.slice('catalog:'.length).trim() || 'default';
      const catalog =
        catalogName === 'default'
          ? defaultCatalog ?? catalogs.default
          : catalogs[catalogName];
      const resolved = catalog?.[name];
      if (typeof resolved === 'string') {
        ranges![name] = resolved;
        changed = true;
      } else if (field !== 'peerDependencies') {
        throw new Error(
          `${name} in ${packageJson.name} refers to the ${catalogName} catalog, which does not define it`,
        );
      }
    }
  }
  if (changed) {
    await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
  }
}

/**
 * Reads the path of the store that pnpm uses for the project, like the Yarn
 * steps read the cache folder of the project. When pnpm can't tell, the
 * bundle keeps the default store, which is the same one on the same disk.
 */
async function readPnpmStorePath(rootDir: string): Promise<string | undefined> {
  try {
    // pnpm records the version that package.json pins in the lockfile on
    // every command, which would change the lockfile of the project here
    const storePath = (
      await runOutput(['pnpm', 'store', 'path'], {
        cwd: rootDir,
        env: { pnpm_config_lockfile: 'false' },
      })
    ).trim();
    return storePath || undefined;
  } catch (error) {
    // A signal, for example from Ctrl+C, stops the bundle
    if ((error as { signal?: unknown }).signal) {
      throw error;
    }
    return undefined;
  }
}

/**
 * Reads the cacheDir setting of the project like pnpm does, with its
 * placeholders expanded. A path that starts with `~/` is in the home directory
 * in pnpm 11, which expands it here, and relative to the project in pnpm 12.
 */
async function readPnpmCachePath(rootDir: string): Promise<string> {
  const cachePath = (
    await runOutput(['pnpm', 'config', 'get', 'cacheDir'], {
      cwd: rootDir,
      env: { pnpm_config_lockfile: 'false' },
    })
  ).trim();
  return resolvePath(rootDir, cachePath);
}

/**
 * Returns the environment that points the offline steps at the store and the
 * metadata cache of the source project, which its install filled. pnpm tells
 * where they are, since it expands placeholders in the settings, prefers the
 * environment over them, and otherwise uses a store on the disk of the
 * project, while the bundle may be on another disk. These are paths on the
 * machine that builds the bundle, so they are not written into the bundle,
 * where pnpm would create them on another machine.
 */
async function readPnpmCacheEnv(
  rootDir: string,
): Promise<Record<string, string>> {
  const rootConfig = await readPnpmWorkspaceConfig(rootDir);
  const storeDir = await readPnpmStorePath(rootDir);
  // The offline steps already get a cache directory from the environment
  const hasCacheEnv = Object.keys(process.env).some(
    key => key.toLowerCase() === 'pnpm_config_cache_dir',
  );
  const cacheDir =
    rootConfig.cacheDir && !hasCacheEnv
      ? await readPnpmCachePath(rootDir)
      : undefined;
  return {
    ...(storeDir && { pnpm_config_store_dir: storeDir }),
    ...(cacheDir && { pnpm_config_cache_dir: cacheDir }),
  };
}

// A version from the registry, without the peer dependencies that pnpm
// appends to it in parentheses
const PLAIN_VERSION_PATTERN = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?$/;

/**
 * Pins the dependencies of the embedded packages to the versions that the
 * lockfile of the project has for them. The embedded packages are directory
 * dependencies of the bundle rather than projects of a workspace, so their
 * lockfile entries don't carry over, and pnpm would resolve their ranges
 * again, possibly to other versions than the project installed for them.
 * Only versions from the registry are pinned, and only when the lockfile
 * entry was resolved from the same range or from a catalog.
 */
async function pinEmbeddedPackageVersions(targetDir: string): Promise<void> {
  const { overrides } = await readPnpmWorkspaceConfig(targetDir);
  const embeddedDirs = Object.values(overrides ?? {}).flatMap(value =>
    typeof value === 'string' && value.startsWith('file:./embedded/')
      ? [value.slice('file:./embedded/'.length)]
      : [],
  );
  if (embeddedDirs.length === 0) {
    return;
  }

  const importers: Record<string, Record<string, unknown>> = {};
  for (const doc of parseAllDocuments(
    await fs.readFile(joinPath(targetDir, 'pnpm-lock.yaml'), 'utf8'),
  )) {
    if (doc instanceof Document) {
      Object.assign(importers, doc.toJS()?.importers);
    }
  }

  for (const dir of embeddedDirs) {
    const importer = importers[dir.split(/[\\/]/).join('/')];
    if (!importer) {
      continue;
    }
    const packageJsonPath = joinPath(
      targetDir,
      'embedded',
      dir,
      'package.json',
    );
    const packageJson = await fs.readJson(packageJsonPath);
    let changed = false;
    for (const field of ['dependencies', 'optionalDependencies']) {
      const ranges = packageJson[field] as Record<string, unknown> | undefined;
      const locked = importer[field] as
        | Record<string, { specifier?: unknown; version?: unknown }>
        | undefined;
      for (const [name, range] of Object.entries(ranges ?? {})) {
        const entry = locked?.[name];
        const version =
          typeof entry?.version === 'string'
            ? entry.version.split('(')[0]
            : undefined;
        const specifier = String(entry?.specifier ?? '');
        if (
          version &&
          PLAIN_VERSION_PATTERN.test(version) &&
          typeof range === 'string' &&
          (specifier === range || specifier.startsWith('catalog:'))
        ) {
          ranges![name] = version;
          changed = true;
        }
      }
    }
    if (changed) {
      await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
    }
  }
}

/**
 * Makes the lockfile entry of the plugin the entry of the root project `.`,
 * and removes the entries of the other projects. pnpm resolves the
 * dependencies of the bundle from the entry of `.`, which in a lockfile of a
 * workspace describes the workspace root, so a dependency that both declare
 * with the same range would get the version of the root rather than the one
 * of the plugin. The entries of local packages are resolved again, since the
 * bundle refers to the embedded copies through overrides.
 */
async function useLockfileEntryOfPlugin(
  lockfilePath: string,
  pluginImporter: string,
): Promise<void> {
  if (pluginImporter === '.') {
    return;
  }
  // A lockfile can have a separate document for the package manager itself
  const docs = parseAllDocuments(await fs.readFile(lockfilePath, 'utf8'));
  let found = false;
  for (const doc of docs) {
    if (!(doc instanceof Document)) {
      continue;
    }
    const importers = doc.get('importers');
    if (!isMap(importers) || !importers.has(pluginImporter)) {
      continue;
    }
    const entry = importers.get(pluginImporter, true);
    for (const item of [...importers.items]) {
      importers.delete(item.key);
    }
    importers.set('.', entry);
    found = true;
  }
  if (!found) {
    console.warn(
      chalk.yellow(
        `The ${chalk.cyan(
          'pnpm-lock.yaml',
        )} of the project has no entry for ${pluginImporter}, so the bundle may get other versions of the dependencies than the plugin. Install the project to update its lockfile.`,
      ),
    );
    return;
  }
  await fs.writeFile(
    lockfilePath,
    // pnpm separates the documents with an empty line
    docs
      .map(doc => doc.toString({ lineWidth: 0, flowCollectionPadding: false }))
      .join('\n'),
  );
}

/**
 * Turns pnpm output about a package that its cache lacks in an offline step
 * into a description of what is missing and which settings decide where pnpm
 * looks for it. pnpm wraps long messages across lines, so the output is
 * matched with collapsed whitespace.
 */
export function describeMissingFromPnpmCache(
  output: string,
): string | undefined {
  // eslint-disable-next-line no-control-regex
  const text = output.replace(/[│├╰─▶×]|\x1b\[[0-9;]*m/g, ' ');
  const collapsed = text.replace(/\s+/g, ' ');

  // Long names are wrapped after a slash or a dash
  const unwrap = (name?: string) => name?.replace(/([/-]) /g, '$1');

  const tarball = collapsed.match(/Failed to fetch tarball for (.+?) from/);
  if (tarball || collapsed.includes('ERR_PNPM_NO_OFFLINE_TARBALL')) {
    const name = unwrap(tarball?.[1]) ?? 'a package';
    return (
      `pnpm has no stored copy of ${name}. The bundle uses the package ` +
      `store of the project, from the storeDir setting in its ` +
      `pnpm-workspace.yaml or else the store that pnpm picks for it, so ` +
      `install the project with the same settings before bundling.`
    );
  }

  const metadata = collapsed.match(
    /.*Failed to resolve (.+?) in package mirror/,
  );
  if (metadata || collapsed.includes('ERR_PNPM_NO_OFFLINE_META')) {
    const name = unwrap(metadata?.[1]) ?? 'a package';
    return (
      `pnpm has no cached metadata for ${name}. The bundle reads the ` +
      `metadata cache of the project, which pnpm keeps per registry, so it ` +
      `uses the registry settings from the .npmrc and pnpm-workspace.yaml of ` +
      `the project and from your user configuration, along with the ` +
      `cacheDir, minimumReleaseAge, and resolutionMode settings. Install the ` +
      `project with the same settings before bundling.`
    );
  }

  return undefined;
}

/**
 * Runs a pnpm step that is offline. When it fails because the pnpm cache
 * lacks a package, the error says which one and which settings decide where
 * pnpm looks for it. The step is not retried online, since a caller that asks
 * for an offline bundle usually has no network to fall back to.
 */
async function runOfflinePnpmStep(
  log: StepLogger,
  description: string,
  step: (output: {
    onStdout: RunOnOutput;
    onStderr: RunOnOutput;
  }) => Promise<void>,
): Promise<void> {
  const chunks: string[] = [];
  const capture =
    (forward: RunOnOutput): RunOnOutput =>
    data => {
      chunks.push(data.toString('utf8'));
      forward(data);
    };

  try {
    await step({
      onStdout: capture(log.logRunOutput('out')),
      onStderr: capture(log.logRunOutput('err')),
    });
  } catch (error) {
    const missing = describeMissingFromPnpmCache(chunks.join(''));
    if (missing) {
      throw new Error(`The offline ${description} failed. ${missing}`);
    }
    throw error;
  }
}

const pnpmSteps: BundlePackageManagerSteps = {
  lockfileName: 'pnpm-lock.yaml',

  async prepareBundleDir({ targetDir, rootDir }) {
    // The bundle pnpm-workspace.yaml is written together with the overrides
    // once those are known, which is before pnpm first runs in the bundle.

    // An earlier bundle in the same directory may have left files that pnpm
    // reads, while the current project may not have them
    for (const file of ['.npmrc', '.pnpmfile.mjs', '.pnpmfile.cjs']) {
      await fs.remove(joinPath(targetDir, file));
    }

    // pnpm keeps its metadata cache per registry, so the offline steps only
    // find the packages of the project when they use the same registries.
    // Auth settings and the credentials in registry URLs are left out, since
    // the offline steps don't use them and the bundle may be shipped. pnpm
    // keeps the metadata cache of a registry without its credentials.
    const npmrcPath = joinPath(rootDir, '.npmrc');
    if (await fs.pathExists(npmrcPath)) {
      // Any line break ends a line, as in pnpm 11, so that a setting can't
      // hide in the value of another. Like in pnpm, the last line of a
      // setting wins, also when that line is left out.
      const registrySettings = new Map<string, string | undefined>();
      for (const line of (await fs.readFile(npmrcPath, 'utf8')).split(
        /[\r\n]+/,
      )) {
        if (NPMRC_REGISTRY_PATTERN.test(line)) {
          const separator = line.indexOf('=');
          registrySettings.set(
            line.slice(0, separator).trim(),
            stripCredentialsFromUrl(readNpmrcValue(line.slice(separator + 1))),
          );
        }
      }
      const registryLines = Array.from(registrySettings).flatMap(
        ([key, url]) => {
          if (url === undefined) {
            return [];
          }
          // A value that pnpm would cut at a comment or unescape is quoted
          const value = /[;#\\]/.test(url) ? JSON.stringify(url) : url;
          return [`${key}=${value}`];
        },
      );
      if (registryLines.length > 0) {
        await fs.writeFile(
          joinPath(targetDir, '.npmrc'),
          `${registryLines.join('\n')}\n`,
        );
      }
    }
  },

  async readRootOverrides({ rootDir, rootPkg }) {
    const rootConfig = await readPnpmWorkspaceConfig(rootDir);
    const overrides = readGroupedSetting(rootConfig.overrides, 'rules');
    if (!overrides || typeof overrides !== 'object') {
      return undefined;
    }
    // pnpm resolves a `$name` reference from the dependencies of the root
    // package.json, which the bundle doesn't have, so it is resolved here
    const rootDependencies: Record<string, string> = {
      ...rootPkg.devDependencies,
      ...rootPkg.dependencies,
      ...rootPkg.optionalDependencies,
    };
    return Object.fromEntries(
      Object.entries(overrides)
        .filter((entry): entry is [string, string] => {
          return typeof entry[1] === 'string';
        })
        .map(([selector, value]) => {
          if (!value.startsWith('$')) {
            return [selector, value];
          }
          const name = value.slice(1);
          if (!Object.hasOwn(rootDependencies, name)) {
            throw new Error(
              `The override of ${selector} refers to ${value}, but the root package.json has no dependency on ${name}`,
            );
          }
          return [selector, rootDependencies[name]];
        }),
    );
  },

  async writeOverrides({ targetDir, rootDir, rootPkg, targetPkg }) {
    const rootConfig = await readPnpmWorkspaceConfig(rootDir);

    // The bundle may be written outside the source project, where the
    // `packageManager` pin of the source root is not found. Carry it over so
    // that pnpm uses the version that created the seeded lockfile.
    if (
      typeof rootPkg.packageManager === 'string' &&
      rootPkg.packageManager.startsWith('pnpm@')
    ) {
      targetPkg.packageManager = rootPkg.packageManager;
    } else if (
      [rootPkg.devEngines?.packageManager]
        .flat()
        .some(entry => entry?.name === 'pnpm')
    ) {
      targetPkg.devEngines = {
        ...(targetPkg.devEngines as Record<string, unknown> | undefined),
        packageManager: rootPkg.devEngines.packageManager,
      };
    }

    // Establish the bundle directory as its own pnpm workspace root, with the
    // same flat node_modules layout that Yarn produces.
    const config: Record<string, unknown> = { nodeLinker: 'hoisted' };
    for (const key of PNPM_SETTINGS_TO_COPY) {
      const value = rootConfig[key];
      if (value === undefined) {
        continue;
      }
      if (PNPM_REGISTRY_SETTINGS.has(key)) {
        // Like in the .npmrc, the credentials are left out, and pnpm keeps
        // its metadata cache of a registry without them
        const stripped = stripUrlCredentials(value);
        if (stripped !== undefined) {
          config[key] = stripped;
        }
      } else {
        config[key] = value;
      }
    }

    // A patch is applied through a file, so the files come along with the
    // setting that names them. The pnpmfiles change what the lockfile
    // resolves to, and their checksum is part of it.
    const copied = await copyPnpmWorkspaceFiles({
      workspaceRootDir: rootDir,
      targetDir,
      settings: rootConfig,
      targetName: 'the bundle',
      // The bundle is pruned before it has a node_modules directory
      checkPackageImports: true,
    });
    // The bundle is usually what gets deployed, so it must not quietly ship
    // an unpatched package
    if (copied.missingPatches.length > 0) {
      throw new Error(
        `The patch files of ${copied.missingPatches
          .map(({ name, path }) => `${name} at ${path}`)
          .join(', ')} were not found, so the bundle can't be patched`,
      );
    }
    if (Object.keys(copied.patchedDependencies).length > 0) {
      config.patchedDependencies = copied.patchedDependencies;
      // The patches of the workspace may be for packages that only other
      // projects of it use, and pnpm fails on unused patches when it resolves
      config.allowUnusedPatches = true;
    }
    if (copied.pnpmfile !== undefined) {
      config.pnpmfile = copied.pnpmfile;
    }

    // pnpm ignores the `resolutions` field, so the merged overrides go into
    // the workspace file instead.
    const overrides = targetPkg.resolutions as
      | Record<string, string>
      | undefined;
    delete targetPkg.resolutions;
    if (overrides && Object.keys(overrides).length > 0) {
      config.overrides = overrides;
    }
    // pnpm resolves these against the directory of the pnpm-workspace.yaml
    const relativeOverrides = Object.entries(overrides ?? {}).filter(
      ([, range]) =>
        /^(?:file|link):(?!~|[A-Za-z]:)/.test(range) &&
        !range.startsWith('file:./embedded/') &&
        !isAbsolute(range.slice('file:'.length)),
    );
    if (relativeOverrides.length > 0) {
      console.warn(
        chalk.yellow(
          `The overrides of ${relativeOverrides
            .map(([selector]) => chalk.cyan(selector))
            .join(
              ', ',
            )} have relative paths, which point to other places from the bundle than from the project. If the bundle depends on these packages, it can't be installed correctly.`,
        ),
      );
    }
    for (const range of Object.values(overrides ?? {})) {
      if (range.startsWith('file:./embedded/')) {
        await resolveEmbeddedCatalogRanges(
          joinPath(targetDir, range.slice('file:'.length), 'package.json'),
          rootConfig,
        );
      }
    }

    // A setting that is neither carried nor known to be irrelevant may change
    // what the bundle installs, so say so rather than let the difference pass
    // unnoticed.
    const notCarried = Object.keys(rootConfig).filter(
      key =>
        !PNPM_SETTINGS_TO_COPY.includes(key) &&
        !PNPM_SETTINGS_SET_BY_BUNDLE.has(key) &&
        !PNPM_SETTINGS_WITHOUT_EFFECT_ON_BUNDLE.has(key),
    );
    if (notCarried.length > 0) {
      console.warn(
        chalk.yellow(
          `These pnpm settings of the project are not carried into the bundle: ${chalk.cyan(
            notCarried.join(', '),
          )}. If the bundle resolves dependencies differently than the ` +
            `project, this is the first place to look.`,
        ),
      );
    }

    await fs.writeFile(
      joinPath(targetDir, 'pnpm-workspace.yaml'),
      stringifyYaml(config),
    );
  },

  async pruneLockfile({ targetDir, rootDir, pluginImporter, verbose }) {
    // The lockfile entries of the embedded packages are read before the
    // entry of the plugin replaces all others
    await pinEmbeddedPackageVersions(targetDir);
    await useLockfileEntryOfPlugin(
      joinPath(targetDir, 'pnpm-lock.yaml'),
      pluginImporter,
    );
    const env = await readPnpmCacheEnv(rootDir);
    const pnpm = await Pnpm.create({ workspaceRootDir: targetDir });
    await runLoggedStep(
      joinPath(targetDir, 'lockfile-prune.log'),
      verbose,
      '[lockfile-prune] ',
      async pruneLog => {
        await runOfflinePnpmStep(pruneLog, 'lockfile prune', async output => {
          // The seeded lockfile belongs to another project, so the prune must
          // be able to rewrite it even where pnpm defaults to a frozen
          // lockfile, such as in CI.
          await pnpm.run(
            ['install', '--lockfile-only', '--no-frozen-lockfile', '--offline'],
            { env, ...output },
          );
        });
      },
    );
  },

  async installDependencies({ targetDir, rootDir, verbose }) {
    const env = await readPnpmCacheEnv(rootDir);
    const pnpm = await Pnpm.create({ workspaceRootDir: targetDir });
    await runLoggedStep(
      joinPath(targetDir, 'pnpm-install.log'),
      verbose,
      '[pnpm-install] ',
      async installLog => {
        await runOfflinePnpmStep(installLog, 'install', async output => {
          await pnpm.install({
            immutable: true,
            offline: true,
            env,
            ...output,
          });
        });
      },
    );
  },

  async cleanupAfterInstall() {
    // pnpm keeps its install state inside node_modules, in the same way that
    // Yarn keeps node_modules/.yarn-state.yml, and leaves nothing behind
    // outside of it.
  },
};

/** Returns the bundle steps for the package manager of the source project. */
export function getBundlePackageManagerSteps(
  packageManager: PackageManager,
): BundlePackageManagerSteps {
  switch (packageManager.name()) {
    case 'yarn':
      return yarnSteps;
    case 'pnpm':
      return pnpmSteps;
    default:
      throw new Error(
        `The package bundle command does not support ${packageManager.name()}`,
      );
  }
}
