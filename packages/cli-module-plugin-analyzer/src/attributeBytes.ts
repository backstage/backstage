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

import { traceImports } from './traceImports';
import { TraceMap, decodedMappings } from '@jridgewell/trace-mapping';
import type { Asset, Compilation } from '@rspack/core';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, resolve } from 'node:path';

export function attributeBytes(
  assets: Asset[],
  compilation: Compilation,
  entryPath: string,
  featurePackage: string,
  rawBytes: number,
) {
  const directories = new Map<string, string | undefined>();
  const totals = new Map<string, number>();

  function packageAt(dir: string): string | undefined {
    if (directories.has(dir)) return directories.get(dir);
    if (dirname(dir) === dir || basename(dir) === 'node_modules')
      return undefined;
    const manifest = resolve(dir, 'package.json');
    const name = existsSync(manifest)
      ? JSON.parse(readFileSync(manifest, 'utf8')).name
      : undefined;
    const owner = name ?? packageAt(dirname(dir));
    directories.set(dir, owner);
    return owner;
  }

  function add(name: string | undefined, bytes: number) {
    if (name && bytes) totals.set(name, (totals.get(name) ?? 0) + bytes);
  }

  for (const asset of assets) {
    const sourceMap = compilation.getAsset(`${asset.name}.map`);
    const content = asset.source.buffer();
    if (!sourceMap) {
      if (asset.info.sourceFilename) {
        add(
          packageAt(
            dirname(resolve(dirname(entryPath), asset.info.sourceFilename)),
          ),
          content.length,
        );
      }
      continue;
    }
    const map = new TraceMap(sourceMap.source.buffer().toString());
    const owners = map.sources.map(source =>
      source && isAbsolute(source)
        ? packageAt(dirname(resolve(source)))
        : undefined,
    );
    const mappings = decodedMappings(map);
    const lines = content.toString().split('\n');
    // Source map columns count UTF-16 code units. Measure the mapped spans in UTF-8 bytes.
    for (const [index, line] of lines.entries()) {
      const segments = mappings[index] ?? [];
      for (const [i, segment] of segments.entries()) {
        if (segment.length === 1) continue;
        const end = segments[i + 1]?.[0] ?? line.length;
        add(owners[segment[1]], Buffer.byteLength(line.slice(segment[0], end)));
      }
    }
  }

  const featureBytes = totals.get(featurePackage) ?? 0;
  totals.delete(featurePackage);
  const traces = traceImports(compilation, entryPath, totals, packageAt);
  const dependencies = Array.from(totals, ([name, bytes]) => {
    const trace = traces.get(name);
    return {
      name,
      rawBytes: bytes,
      importPath: trace?.importPath,
      importerCount: trace?.importers.size,
    };
  }).sort((a, b) => b.rawBytes - a.rawBytes || a.name.localeCompare(b.name));
  const unattributedBytes =
    rawBytes -
    featureBytes -
    dependencies.reduce((sum, dep) => sum + dep.rawBytes, 0);
  return { featureBytes, dependencies, unattributedBytes };
}
