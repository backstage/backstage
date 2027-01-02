/*
 * Copyright 2023 The Backstage Authors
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

import fs from 'fs-extra';
import npmPackList from 'npm-packlist';
import { resolve as resolvePath, posix as posixPath } from 'node:path';
import {
  BackstagePackageJson,
  PackageGraphNode,
  PackageRoles,
} from '@backstage/cli-node';
import { loadConfigSchema } from '@backstage/config-loader';
import type { ConfigSchemaError } from '@backstage/config-loader';
import { readEntryPoints, SCRIPT_EXTS } from '../entryPoints';
import { getEntryPointDefaultFeatureType } from '../typeDistProject';
import { Project } from 'ts-morph';
import { targetPaths } from '@backstage/cli-common';
import { resolveYarnCatalogRanges, YarnCatalogs } from './yarnCatalogs';

const PKG_PATH = 'package.json';
const PKG_BACKUP_PATH = 'package.json-prepack';
const GENERATED_CONFIG_SCHEMA_PATH = 'config.schema.json';

const SKIPPED_KEYS = ['access', 'registry', 'tag'];

interface ProductionPackOptions {
  packageDir: string;
  targetDir?: string;
  configSchema?: ConfigSchemaValue;
  /**
   * Enables package feature detection using this TS-morph project.
   */
  featureDetectionProject?: Project;
  /**
   * Loads the Yarn catalogs to resolve `catalog:` dependency ranges with.
   */
  loadYarnCatalogs?: (pkg: object) => Promise<YarnCatalogs | undefined>;
}

type ConfigSchemaValue = Record<string, unknown>;

type CompilePackageConfigSchemasOptions = {
  onSchemaError?: (error: ConfigSchemaError) => void;
};

type PackageJsonWithConfigSchema = BackstagePackageJson & {
  configSchema?: string | ConfigSchemaValue;
};

function getTypeScriptConfigSchemaPath(pkg: BackstagePackageJson) {
  const configSchema = (pkg as PackageJsonWithConfigSchema).configSchema;
  return typeof configSchema === 'string' && configSchema.endsWith('.d.ts')
    ? configSchema
    : undefined;
}

export async function compilePackageConfigSchemas(
  packages: Pick<PackageGraphNode, 'name' | 'dir' | 'packageJson'>[],
  options: CompilePackageConfigSchemasOptions = {},
) {
  const schemaPackages = packages.flatMap(pkg => {
    const schemaPath = getTypeScriptConfigSchemaPath(pkg.packageJson);
    return schemaPath ? [{ ...pkg, schemaPath }] : [];
  });
  if (schemaPackages.length === 0) {
    return new Map<string, ConfigSchemaValue>();
  }

  const schema = await loadConfigSchema({
    dependencies: [],
    packagePaths: schemaPackages.map(pkg =>
      resolvePath(pkg.dir, 'package.json'),
    ),
    excludePackageDependencies: true,
    onSchemaError: options.onSchemaError,
  });
  const serialized = schema.serialize() as {
    schemas: Array<{
      packageName: string;
      path: string;
      value: ConfigSchemaValue;
    }>;
  };
  const expectedPaths = new Map(
    schemaPackages.map(pkg => [pkg.name, resolvePath(pkg.dir, pkg.schemaPath)]),
  );
  const result = new Map<string, ConfigSchemaValue>();
  for (const entry of serialized.schemas) {
    if (
      expectedPaths.get(entry.packageName) ===
      resolvePath(process.cwd(), entry.path)
    ) {
      result.set(entry.packageName, entry.value);
    }
  }
  // Use an unconstrained fallback so productionPack doesn't retry omitted schemas in strict mode.
  if (options.onSchemaError) {
    for (const { name } of schemaPackages) {
      if (!result.has(name)) {
        result.set(name, {});
      }
    }
  }
  return result;
}

/**
 * Derives the engines field for a published package from the engines field of
 * the workspace root. The `^X.Y.Z` range with the highest major version of the `node` engine is widened
 * to `>=X.Y.Z`, so that future Node.js releases are accepted while the minimum
 * version of each supported release line is still enforced.
 */
export function derivePackageEngines(
  rootEngines: Record<string, string>,
): Record<string, string> {
  const engines = { ...rootEngines };
  if (typeof engines.node === 'string') {
    const ranges = engines.node.split('||').map(r => r.trim());
    // Find the range that starts at the highest major version, regardless of
    // the order in which the ranges are listed. It's widened only if it's a
    // caret range, since anything else may already be open ended or bounded
    // on purpose.
    let highest: { index: number; major: number } | undefined;
    ranges.forEach((range, index) => {
      const match = range.match(/\d+/);
      const major = match ? Number(match[0]) : undefined;
      if (major !== undefined && (!highest || major > highest.major)) {
        highest = { index, major };
      }
    });
    const caret =
      highest && ranges[highest.index].match(/^\^\s*(\d+(?:\.\d+){0,2})$/);
    if (highest && caret) {
      ranges[highest.index] = `>=${caret[1]}`;
    }
    engines.node = ranges.join(' || ');
  }
  return engines;
}

function isWebPackage(pkg: BackstagePackageJson): boolean {
  const role = PackageRoles.getRoleFromPackage(pkg);
  return (
    role !== undefined && PackageRoles.getRoleInfo(role).platform === 'web'
  );
}

async function readRootEngines(): Promise<Record<string, string> | undefined> {
  const rootPkgPath = targetPaths.resolveInstallationRoot(PKG_PATH);
  if (!(await fs.pathExists(rootPkgPath))) {
    return undefined;
  }
  const rootPkg = await fs.readJson(rootPkgPath);
  const engines = rootPkg.engines;
  if (!engines || typeof engines !== 'object') {
    return undefined;
  }
  return Object.keys(engines).length > 0 ? engines : undefined;
}

export async function productionPack(options: ProductionPackOptions) {
  const { packageDir, targetDir } = options;
  const pkgPath = resolvePath(packageDir, PKG_PATH);
  const pkgContent = await fs.readFile(pkgPath, 'utf8');
  const pkg = JSON.parse(pkgContent) as BackstagePackageJson;

  // If we're making the update in-line, back up the package.json
  if (!targetDir) {
    await fs.writeFile(PKG_BACKUP_PATH, pkgContent);
  }

  // This mutates pkg to fill in index exports, so call it before applying publishConfig
  await rewriteEntryPoints(pkg, packageDir, options.featureDetectionProject);

  // TODO(Rugvip): Once exports are rolled out more broadly we should deprecate and remove this behavior
  const publishConfig = pkg.publishConfig ?? {};
  for (const key of Object.keys(publishConfig)) {
    if (!SKIPPED_KEYS.includes(key)) {
      (pkg as any)[key] = publishConfig[key as keyof typeof publishConfig];
    }
  }

  // Packages that run on Node.js and don't declare their own engines inherit
  // them from the root. Frontend packages don't run on Node.js, so they're
  // skipped, and an empty engines field opts a package out.
  const pkgWithEngines = pkg as { engines?: Record<string, string> };
  if (pkgWithEngines.engines) {
    if (Object.keys(pkgWithEngines.engines).length === 0) {
      delete pkgWithEngines.engines;
    }
  } else if (!isWebPackage(pkg)) {
    const rootEngines = await readRootEngines();
    if (rootEngines) {
      pkgWithEngines.engines = derivePackageEngines(rootEngines);
    }
  }

  // We remove the dependencies from package.json of packages that are marked
  // as bundled, so that yarn doesn't try to install them.
  if (pkg.bundled) {
    delete pkg.dependencies;
    delete pkg.devDependencies;
    delete pkg.peerDependencies;
    delete pkg.optionalDependencies;
  }

  const yarnCatalogs = await options.loadYarnCatalogs?.(pkg);
  if (yarnCatalogs) {
    resolveYarnCatalogRanges(pkg, yarnCatalogs);
  }

  const sourceConfigSchemaPath = getTypeScriptConfigSchemaPath(pkg);
  let generatedConfigSchema: ConfigSchemaValue | undefined;
  if (sourceConfigSchemaPath) {
    generatedConfigSchema =
      options.configSchema ??
      (
        await compilePackageConfigSchemas([
          { name: pkg.name, dir: packageDir, packageJson: pkg },
        ])
      ).get(pkg.name);
    if (!generatedConfigSchema) {
      throw new Error(`Failed to compile configuration schema for ${pkg.name}`);
    }

    (pkg as PackageJsonWithConfigSchema).configSchema =
      GENERATED_CONFIG_SCHEMA_PATH;
    if (pkg.files) {
      pkg.files = pkg.files.map(path =>
        path === sourceConfigSchemaPath ? GENERATED_CONFIG_SCHEMA_PATH : path,
      );
      if (!pkg.files.includes(GENERATED_CONFIG_SCHEMA_PATH)) {
        pkg.files.push(GENERATED_CONFIG_SCHEMA_PATH);
      }
    }
  }

  if (targetDir) {
    // Lists all dist files, respecting .npmignore, files field in package.json, etc.
    const filePaths = await npmPackList({
      path: packageDir,
      // This makes sure we use the updated package.json when listing files
      packageJsonCache: new Map([
        [resolvePath(packageDir, PKG_PATH), pkg],
      ]) as any, // Seems like this parameter type is wrong,
    });

    await fs.ensureDir(targetDir);
    for (const filePath of filePaths.sort()) {
      if (filePath === sourceConfigSchemaPath) {
        continue;
      }
      const target = resolvePath(targetDir, filePath);
      if (filePath === PKG_PATH) {
        await fs.writeJson(target, pkg, { encoding: 'utf8', spaces: 2 });
      } else {
        await fs.copy(resolvePath(packageDir, filePath), target);
      }
    }
    if (generatedConfigSchema) {
      await fs.writeJson(
        resolvePath(targetDir, GENERATED_CONFIG_SCHEMA_PATH),
        generatedConfigSchema,
        { encoding: 'utf8', spaces: 2 },
      );
    }
  } else {
    if (generatedConfigSchema) {
      await fs.writeJson(
        resolvePath(packageDir, GENERATED_CONFIG_SCHEMA_PATH),
        generatedConfigSchema,
        { encoding: 'utf8', spaces: 2 },
      );
    }
    await fs.writeJson(pkgPath, pkg, { encoding: 'utf8', spaces: 2 });
  }
}

// Reverts the changes made by productionPack when called without a targetDir.
export async function revertProductionPack(packageDir: string) {
  // postpack isn't called by yarn right now, so it needs to be called manually
  try {
    await fs.move(PKG_BACKUP_PATH, PKG_PATH, { overwrite: true });

    // Check if we're shipping types for other release stages, clean up in that case
    const pkg = await fs.readJson(PKG_PATH);

    if (getTypeScriptConfigSchemaPath(pkg)) {
      await fs.remove(resolvePath(packageDir, GENERATED_CONFIG_SCHEMA_PATH));
    }

    // Remove any extra entrypoint backwards compatibility directories
    const entryPoints = readEntryPoints(pkg);
    for (const entryPoint of entryPoints) {
      if (entryPoint.mount !== '.' && SCRIPT_EXTS.includes(entryPoint.ext)) {
        await fs.remove(resolvePath(packageDir, entryPoint.name));
      }
    }
  } catch (error) {
    console.warn(
      `Failed to restore package.json, ${error}. ` +
        'Your package will be fine but you may have ended up with some garbage in the repo.',
    );
  }
}

const EXPORT_MAP = {
  import: '.esm.js',
  require: '.cjs.js',
  types: '.d.ts',
};

/**
 * Rewrites the exports field in package.json to point to dist files, as
 * well as returning a function that creates backwards compatibility
 * entry points for importers that don't support exports.
 */
async function rewriteEntryPoints(
  pkg: BackstagePackageJson,
  packageDir: string,
  featureDetectionProject?: Project,
) {
  const distPath = resolvePath(packageDir, 'dist');
  if (!(await fs.pathExists(distPath))) {
    return undefined;
  }
  const distFiles = await fs.readdir(distPath);
  const outputExports = {} as Record<string, string | Record<string, string>>;

  const entryPoints = readEntryPoints(pkg);

  // Clear to ensure a clean slate before adding entries back in further down
  if (pkg.typesVersions) {
    pkg.typesVersions = undefined;
  }

  for (const entryPoint of entryPoints) {
    if (!SCRIPT_EXTS.includes(entryPoint.ext)) {
      // Non-script files (like CSS) get their paths rewritten from src/ to dist/
      outputExports[entryPoint.mount] = entryPoint.path.replace(
        /^(\.\/)?src\//,
        './dist/',
      );
      continue;
    }

    let exp = {} as Record<string, string>;

    for (const [key, ext] of Object.entries(EXPORT_MAP)) {
      const name = `${entryPoint.name}${ext}`;
      if (distFiles.includes(name)) {
        exp[key] = `./${posixPath.join(`dist`, name)}`;
      }
    }

    // Our current tooling relies on the typesVersions field rather than export.*.types
    if (exp.types) {
      if (!pkg.typesVersions) {
        pkg.typesVersions = { '*': {} };
      }
      if (entryPoint.name !== 'index') {
        pkg.typesVersions['*'][entryPoint.name] = [
          `dist/${entryPoint.name}.d.ts`,
        ];
      }
    }

    exp.default = exp.require ?? exp.import;

    // Find the default export type for the entry point, if feature detection is active
    if (exp.types && featureDetectionProject) {
      const defaultFeatureType =
        pkg.backstage?.role &&
        getEntryPointDefaultFeatureType(
          pkg.backstage?.role,
          packageDir,
          featureDetectionProject,
          exp.types,
        );

      if (defaultFeatureType) {
        // This ensures that the `backstage` field is at the top of the
        // `exports` field in the package.json because order is important.
        // https://nodejs.org/docs/latest-v20.x/api/packages.html#conditional-exports
        //
        // Adding this to the `exports` field in the package.json is to temporarily
        // support any existing behavior that relies on this, however not all packages
        // have exports field in their package.json.
        exp = { backstage: defaultFeatureType, ...exp };

        // Add the default feature type to the backstage metadata in the package.json
        pkg.backstage = pkg.backstage ?? {};
        pkg.backstage.features = pkg.backstage.features ?? {};
        pkg.backstage.features[entryPoint.mount] = defaultFeatureType;
      }
    }

    if (entryPoint.mount === '.') {
      if (exp.default) {
        pkg.main = exp.default;
      }
      if (exp.import) {
        pkg.module = exp.import;
      }
      if (exp.types) {
        pkg.types = exp.types;
      }
    }

    if (Object.keys(exp).length > 0) {
      outputExports[entryPoint.mount] = exp;
    }
  }

  // Make sure package.json is also available in typesVersions if present
  if (pkg.typesVersions?.['*']) {
    pkg.typesVersions['*']['package.json'] = ['package.json'];
  }

  if (pkg.exports) {
    pkg.exports = outputExports;
    // We treat package.json as a fixed export that is always available in the published package
    pkg.exports['./package.json'] = './package.json';
  }

  return undefined;
}
