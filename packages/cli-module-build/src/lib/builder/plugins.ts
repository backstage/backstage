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
import MagicString from 'magic-string';
import postcss from 'postcss';
import postcssImport from 'postcss-import';
import {
  basename,
  dirname,
  isAbsolute,
  posix,
  resolve as resolvePath,
  relative as relativePath,
} from 'node:path';
import { createFilter } from 'rollup-pluginutils';
import { Plugin } from 'rollup';
import { EntryPoint } from '../entryPoints';

type ForwardFileImportsOptions = {
  /** The source directory, whose structure is kept in the output directory. */
  srcDir: string;
  include: Array<string | RegExp> | string | RegExp | null;
  exclude?: Array<string | RegExp> | string | RegExp | null;
};

/**
 * This rollup plugin keeps all encountered asset imports in the output, and
 * copies the imported files into the output directory.
 *
 * For example `import ImageUrl from './my-image.png'` inside `src/MyComponent` will
 * cause `src/MyComponent/my-image.png` to be copied to the output directory at the
 * path `dist/MyComponent/my-image.png`. The import is updated to point there from
 * the output file it ends up in, which isn't always at the path of the source file.
 */
export function forwardFileImports(options: ForwardFileImportsOptions): Plugin {
  const filter = createFilter(options.include, options.exclude);

  // Each asset gets an ID that is independent of where it's imported from, and
  // is replaced by a relative path once we know which output file it ends up in.
  // The file name is included since it's used to name variables in the output.
  const assetIds = new Map<string, string>();
  const assetFiles = new Array<string>();
  const assetIdPattern = /backstage-asset:(\d+)\/[^"'`]+/g;

  // The files to copy to the output, by their path in the output directory
  const outputFiles = new Map<string, string>();

  // The output directory is shared between outputs, so we avoid copying again
  const copiedFiles = new Set<string>();

  const getOutputPath = async (file: string) => {
    // Module paths are always real paths, but the source directory may not exist
    const packageDir = await fs.realpath(dirname(options.srcDir));
    return (
      relativePath(resolvePath(packageDir, basename(options.srcDir)), file)
        .replaceAll('\\', '/')
        // Files outside of the source directory should still end up in the output
        .replace(/^(?:\.\.\/)+/, parents => parents.replaceAll('..', '_'))
        // Directories with this name are trimmed from published packages
        .replaceAll('node_modules', 'node_modules_dist')
    );
  };

  return {
    name: 'forward-file-imports',
    resolveId: {
      order: 'pre',
      async handler(source, importer) {
        if (
          !importer ||
          !(source.startsWith('.') || isAbsolute(source)) ||
          !filter(source)
        ) {
          return null;
        }
        // Importers are real paths, but absolute imports may not be
        const file = isAbsolute(source)
          ? await fs.realpath(source).catch(() => source)
          : resolvePath(dirname(importer), source);
        let id = assetIds.get(file);
        if (!id) {
          const name = encodeURIComponent(basename(file)).replaceAll(
            "'",
            '%27',
          );
          id = `backstage-asset:${assetFiles.length}/${name}`;
          assetIds.set(file, id);
          assetFiles.push(file);
        }
        return { id, external: true, moduleSideEffects: false };
      },
    },
    async renderChunk(code, chunk) {
      const result = new MagicString(code);
      for (const match of code.matchAll(assetIdPattern)) {
        const file = assetFiles[Number(match[1])];
        const outputPath = await getOutputPath(file);
        const existing = outputFiles.get(outputPath);
        if (existing && existing !== file) {
          this.error(
            `Assets ${existing} and ${file} would both be written to ${outputPath} in the output directory, rename or move one of them`,
          );
        }
        outputFiles.set(outputPath, file);

        const path = posix.relative(posix.dirname(chunk.fileName), outputPath);
        result.update(
          match.index,
          match.index + match[0].length,
          (path.startsWith('../') ? path : `./${path}`).replace(
            /['"`\\]/g,
            '\\$&',
          ),
        );
      }
      if (!result.hasChanged()) {
        return null;
      }
      return {
        code: result.toString(),
        map: result.generateMap({ hires: 'boundary' }),
      };
    },
    async generateBundle(outputOptions, _bundle, isWrite) {
      if (!isWrite) {
        return;
      }
      const dir = outputOptions.dir || dirname(outputOptions.file!);
      await Promise.all(
        Array.from(outputFiles, async ([outputPath, file]) => {
          const targetFile = resolvePath(dir, outputPath);
          if (copiedFiles.has(targetFile)) {
            return;
          }
          copiedFiles.add(targetFile);
          await fs.ensureDir(dirname(targetFile));
          await fs.copyFile(file, targetFile);
        }),
      );
    },
  };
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
