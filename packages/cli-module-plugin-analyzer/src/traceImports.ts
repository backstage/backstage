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

import { targetPaths } from '@backstage/cli-common';
import {
  ConcatenatedModule,
  type Compilation,
  type Module,
} from '@rspack/core';
import { dirname, isAbsolute, relative, sep } from 'node:path';

export function traceImports(
  compilation: Compilation,
  entryPath: string,
  packages: ReadonlyMap<string, number>,
  packageAt: (dir: string) => string | undefined,
) {
  const traces = new Map<
    string,
    { importPath: string[]; importers: Set<string> }
  >();
  const graph = compilation.moduleGraph;
  const entry = compilation.entries.get('main')?.dependencies[0];
  const compiledEntry = entry && graph.getModule(entry);
  if (!compiledEntry) return traces;
  const root =
    compiledEntry instanceof ConcatenatedModule
      ? compiledEntry.rootModule
      : compiledEntry;

  // Breadth-first traversal gives one shortest chain. Count boundary importers
  // even when a target was already visited through another chain.
  const queue = [root];
  const parents = new Map<string, Module | undefined>([
    [root.identifier(), undefined],
  ]);
  const repoRoot = targetPaths.installationRootDir;
  for (let i = 0; i < queue.length; ++i) {
    const current = queue[i];
    const file = current === root ? entryPath : current.nameForCondition();
    const owner =
      file && isAbsolute(file) ? packageAt(dirname(file)) : undefined;
    for (const connection of graph.getOutgoingConnectionsInOrder(current)) {
      const targetModule = connection.module;
      const next =
        targetModule instanceof ConcatenatedModule
          ? targetModule.rootModule
          : targetModule;
      if (!next || connection.getActiveState('main') !== true) continue;
      const id = next.identifier();
      if (!parents.has(id)) {
        parents.set(id, current);
        queue.push(next);
      }
      const targetFile = next.nameForCondition();
      if (!file || !isAbsolute(file) || !targetFile || !isAbsolute(targetFile))
        continue;
      const target = packageAt(dirname(targetFile));
      if (!target || target === owner || !packages.has(target)) continue;
      let trace = traces.get(target);
      if (!trace) {
        const chain = [targetFile];
        for (
          let mod: Module | undefined = current;
          mod;
          mod = parents.get(mod.identifier())
        ) {
          const resource = mod === root ? entryPath : mod.nameForCondition();
          const label = resource && isAbsolute(resource) ? resource : mod.type;
          if (chain[chain.length - 1] !== label) chain.push(label);
        }
        trace = {
          importPath: chain
            .reverse()
            .map(resource =>
              isAbsolute(resource)
                ? relative(repoRoot, resource).split(sep).join('/')
                : resource,
            ),
          importers: new Set<string>(),
        };
        traces.set(target, trace);
      }
      trace.importers.add(file);
    }
  }
  return traces;
}
