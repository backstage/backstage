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

import { createRequire } from 'node:module';
import { dirname, relative, resolve, sep } from 'node:path';
import { API, formatDiagnostics, type Program } from 'typescript/async';
import { createFileSystemLayer } from 'typescript/fs';
import * as ts from 'typescript/ast';
import type { DeclarationOrigin } from './generateTypeScriptReport';

export async function createDeclarations(
  api: API,
  root: string,
  workspace: Array<{ dir: string; entries: { source: string }[] }>,
  packages: typeof workspace,
) {
  const config = await api.parseConfigFile(resolve(root, 'tsconfig.json'));
  if (config.errors.length) {
    throw new Error(formatDiagnostics(config.errors, api));
  }
  // Use a separate virtual directory so stale on-disk files never satisfy
  // imports that disappeared from the latest declaration emit.
  const outDir = resolve(root, '.api-report-types');
  const declaration = (source: string) =>
    resolve(
      outDir,
      relative(root, source).replace(/(?:\.d)?\.([cm]?)tsx?$/, '.d.$1ts'),
    );
  const sources = packages.flatMap(p => p.entries.map(e => e.source));
  let fileSystem;
  const origins = new Map<string, DeclarationOrigin>();

  // Apps normally import the ambient asset declarations, but their entry
  // points aren't part of the package API graph.
  const ambient: string[] = config.fileNames.filter(f =>
    /\.d\.[cm]?ts$/.test(f),
  );
  try {
    const projectRequire = createRequire(resolve(root, 'package.json'));
    ambient.push(
      projectRequire.resolve('@backstage/cli/asset-types/asset-types.d.ts'),
    );
  } catch (error) {
    if (
      error.code !== 'MODULE_NOT_FOUND' &&
      error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED'
    ) {
      throw error;
    }
  }

  const program = await api.createProgram(
    [...workspace.flatMap(p => p.entries.map(e => e.source)), ...ambient],
    {
      ...config.options,
      rootDir: root,
      declarationDir: outDir,
      outDir,
      incremental: false,
      noEmit: false,
      declaration: true,
      emitDeclarationOnly: true,
      stripInternal: true,
    },
  );
  try {
    const result =
      packages.length < workspace.length
        ? await emitSelected(
            program,
            packages.map(p => p.dir),
          )
        : await program.emitToString();
    if (result.emitSkipped || result.diagnostics.length) {
      throw new Error(
        `Declaration emit failed: ${formatDiagnostics(
          result.diagnostics,
          program,
        )}`,
      );
    }
    for (const [file, output] of result.outputFiles) {
      if (!output.sourceFileName) {
        continue;
      }
      const origin: DeclarationOrigin = {
        path: program.getCanonicalFileName(output.sourceFileName),
      };
      origins.set(program.getCanonicalFileName(file), origin);
      // When a component has static properties, TS can emit a function
      // and namespace pair without the original variable's release tag.
      if (output.text.includes('namespace ')) {
        const source = await program.getSourceFile(output.sourceFileName);
        origin.variableTags = new Map();
        for (const stmt of source?.statements ?? []) {
          if (!ts.isVariableStatement(stmt)) {
            continue;
          }
          for (const decl of stmt.declarationList.declarations) {
            if (ts.isIdentifier(decl.name)) {
              origin.variableTags.set(
                decl.name.text,
                ts.getJSDocTags(stmt).map(t => t.tagName.text),
              );
            }
          }
        }
      }
    }
    const files = new Map<string, string>(
      Array.from(
        result.outputFiles,
        ([file, output]) => [file, output.text] as const,
      ),
    );
    // TypeScript doesn't emit handwritten declaration files. Mirror local
    // inputs so relative imports and declaration-only entry points resolve.
    for (const file of await program.getSourceFileNames()) {
      if (!/\.d\.[cm]?ts$/.test(file) || /[/\\]node_modules[/\\]/.test(file)) {
        continue;
      }
      const path = resolve(file);
      if (!workspace.some(p => path.startsWith(p.dir + sep))) continue;
      const dest = declaration(path);
      if (files.has(dest)) continue;
      const input = await program.getSourceFile(file);
      if (input) files.set(dest, input.text);
    }
    fileSystem = createFileSystemLayer([...files]);
  } finally {
    await program.dispose();
  }
  // Share one immutable declaration program across all package workers.
  const snapshot = await api.createSnapshot({
    fileSystem,
    createPrograms: [
      {
        rootFiles: sources.map(declaration),
        compilerOptions: {
          types: [],
          noLib: true,
          module: config.options.module,
          moduleResolution: config.options.moduleResolution,
        },
      },
    ],
  });
  return { snapshot, declaration, outDir, origins };
}

// Keep the same program for partial and full runs. TypeScript uses the set of
// visible re-exports when choosing import paths for inferred return types.
async function emitSelected(program: Program, dirs: string[]) {
  const files = (await program.getSourceFileNames()).filter(
    file =>
      !/\.d\.[cm]?ts$/.test(file) &&
      dirs.some(dir => resolve(file).startsWith(dir + sep)),
  );
  const result = await program.getDeclarationEmit(files);
  // A few packages reference other workspaces via relative imports. Check
  // parent-relative string literals conservatively, including import types,
  // require calls and re-exports. False positives only cost a full emit.
  for (const { text, sourceFileName } of result.outputFiles.values()) {
    if (!text.includes('../')) {
      continue;
    }
    if (!sourceFileName) {
      return program.emitToString();
    }
    for (const match of text.matchAll(/['"](\.\.\/[^'"\n]+)['"]/g)) {
      const target = resolve(dirname(sourceFileName), match[1]);
      if (!dirs.some(dir => target.startsWith(dir + sep))) {
        return program.emitToString();
      }
    }
  }
  return result;
}
