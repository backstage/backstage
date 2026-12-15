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

import fs from 'fs-extra';
import postcss from 'postcss';
import postcssImport from 'postcss-import';
import {
  dirname,
  sep,
  isAbsolute,
  resolve as resolvePath,
  relative as relativePath,
} from 'node:path';
import { createFilter } from 'rollup-pluginutils';
import { Plugin, InputOptions, HasModuleSideEffects } from 'rollup';
import { EntryPoint } from '../entryPoints';

type ForwardFileImportsOptions = {
  targetDir: string;
  inlineDirs?: Array<{ dir: string; name: string }>;
  include: Array<string | RegExp> | string | RegExp | null;
  exclude?: Array<string | RegExp> | string | RegExp | null;
};

/**
 * This rollup plugin leaves all encountered asset imports as-is, but
 * copies the imported files into the output directory.
 *
 * For example `import ImageUrl from './my-image.png'` inside `src/MyComponent` will
 * cause `src/MyComponent/my-image.png` to be copied to the output directory at the
 * path `dist/MyComponent/my-image.png`. The import itself will stay, but be resolved,
 * resulting in something like `import ImageUrl from './MyComponent/my-image.png'`
 */
export function forwardFileImports(options: ForwardFileImportsOptions) {
  const filter = createFilter(options.include, options.exclude);

  const assetSources = new Map<string, string>();
  const roots = [
    { dir: options.targetDir, prefix: '' },
    ...(options.inlineDirs ?? []).map(({ dir, name }) => ({
      dir,
      prefix: `_inline/${encodeURIComponent(name)}/`,
    })),
  ];

  // We keep track of output directories that we've already copied files
  // into, so that we don't duplicate that work
  const generatedFor = new Set<string>();

  return {
    name: 'forward-file-imports',
    outputOptions(output) {
      const paths: Record<string, string> = {};
      for (const [outputPath, source] of assetSources) {
        paths[source] = outputPath;
      }
      return { ...output, paths };
    },
    async generateBundle(outputOptions, bundle, isWrite) {
      if (!isWrite) {
        return;
      }

      const dir = outputOptions.dir || dirname(outputOptions.file!);
      if (generatedFor.has(dir)) {
        return;
      }

      if (
        !Object.values(bundle).some(
          file => file.type === 'chunk' && file.facadeModuleId,
        )
      ) {
        return;
      }
      generatedFor.add(dir);
      await Promise.all(
        Array.from(assetSources, async ([outputPath, source]) => {
          const targetFile = resolvePath(dir, outputPath);
          await fs.ensureDir(dirname(targetFile));
          await fs.copyFile(source, targetFile);
        }),
      );
    },
    options(inputOptions) {
      // We're in control of the config ourselves, so these are just checks to
      // make sure we don't update the config but forget about the config
      // overrides here
      const treeshake = inputOptions.treeshake;
      if (treeshake !== undefined && typeof treeshake !== 'object') {
        throw new Error(
          'Expected treeshake input config to be an object or not set',
        );
      }
      if (treeshake?.moduleSideEffects) {
        throw new Error('treeshake.moduleSideEffects must not be set');
      }

      const moduleSideEffects: HasModuleSideEffects = id => !filter(id);

      const origExternal = inputOptions.external;

      // We decorate any existing `external` option with our own way of determining
      // if a module should be external. The can't use `resolveId`, since asset files
      // aren't passed there, might be some better way to do this though.
      const external: InputOptions['external'] = (id, importer, isResolved) => {
        // Call to inner external option
        if (
          typeof origExternal === 'function' &&
          origExternal(id, importer, isResolved)
        ) {
          return true;
        }

        if (Array.isArray(origExternal) && origExternal.includes(id)) {
          return true;
        }

        // The piece that we're adding
        if (!filter(id)) {
          return false;
        }

        // Confidence check, dunno if this can happen
        if (!importer) {
          throw new Error(`Unknown importer of file module ${id}`);
        }

        // Resolve relative imports to the full file URL, for deduping and copying later
        const fullId = resolvePath(dirname(importer), id);
        // Use the same path for Rollup imports and copies, even when the
        // entry point lives in a subdirectory and is emitted as dist/index.
        for (const { dir, prefix } of roots) {
          const path = relativePath(dir, fullId);
          if (isAbsolute(path) || path.startsWith(`..${sep}`)) {
            continue;
          }
          const outputPath =
            prefix +
            path
              .split(sep)
              .join('/')
              .replace(/^src\//, '');
          const previous = assetSources.get(outputPath);
          if (previous && previous !== fullId) {
            throw new Error(
              `Assets '${previous}' and '${fullId}' both map to '${outputPath}'`,
            );
          }
          assetSources.set(outputPath, fullId);
          return true;
        }
        throw new Error(
          `Asset '${fullId}' is outside the package and its inlined dependencies`,
        );
      };

      return {
        ...inputOptions,
        external,
        treeshake: { ...treeshake, moduleSideEffects },
      };
    },
  } satisfies Plugin;
}

interface CssEntryPointsOptions {
  entryPoints: EntryPoint[];
  targetDir: string;
}

/**
 * Rollup plugin that bundles CSS entry points using postcss-import.
 * CSS files declared in package.json exports are processed and emitted
 * as part of the Rollup bundle.
 */
export function cssEntryPoints(options: CssEntryPointsOptions): Plugin {
  const cssEntries = options.entryPoints.filter(ep => ep.ext === '.css');

  // Track output directories we've already emitted CSS to, to avoid duplicates
  // when Rollup runs generateBundle multiple times (once per output format)
  const generatedFor = new Set<string>();

  return {
    name: 'backstage-css-entry-points',

    async generateBundle(outputOptions, _bundle, isWrite) {
      if (!isWrite) {
        return;
      }

      const dir = outputOptions.dir || dirname(outputOptions.file!);
      if (generatedFor.has(dir)) {
        return;
      }
      generatedFor.add(dir);

      for (const entryPoint of cssEntries) {
        const sourcePath = resolvePath(options.targetDir, entryPoint.path);
        // Strip the src/ prefix to create an output filename relative to the Rollup output directory
        const outputPath = entryPoint.path.replace(/^(\.\/)?src\//, '');

        // Read source CSS
        const source = await fs.readFile(sourcePath, 'utf8');

        // Bundle @import statements using postcss-import
        const result = await postcss([postcssImport()]).process(source, {
          from: sourcePath,
        });

        // Emit the bundled CSS as an asset
        this.emitFile({
          type: 'asset',
          fileName: outputPath,
          source: result.css,
        });
      }
    },
  };
}
