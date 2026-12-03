/*
 * Copyright 2025 The Backstage Authors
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

import fs from 'node:fs';
import { join } from 'node:path';
import type * as TypeScript from 'typescript';
import { requireProjectTool } from '../projectTools';

type TypeScriptModule = typeof TypeScript;

/**
 * Merges duplicate imports and removes unused ones in a single file, using
 * the same logic as the "Organize Imports" action of the TypeScript language
 * service.
 */
function organizeFileImports(ts: TypeScriptModule, filePath: string): void {
  const content = fs.readFileSync(filePath, 'utf8');
  const host: TypeScript.LanguageServiceHost = {
    getCompilationSettings: () => ({}),
    getScriptFileNames: () => [filePath],
    getScriptVersion: () => '0',
    getScriptSnapshot: fileName =>
      fileName === filePath ? ts.ScriptSnapshot.fromString(content) : undefined,
    getCurrentDirectory: () => process.cwd(),
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    fileExists: fileName => fileName === filePath,
    readFile: fileName => (fileName === filePath ? content : undefined),
  };
  const service = ts.createLanguageService(host);
  try {
    const changes = service.organizeImports(
      { type: 'file', fileName: filePath },
      {},
      {},
    );
    const edits = changes.flatMap(change => change.textChanges);
    // Apply from the end of the file so earlier offsets stay valid
    const result = [...edits]
      .sort((a, b) => b.span.start - a.span.start)
      .reduce(
        (text, edit) =>
          text.slice(0, edit.span.start) +
          edit.newText +
          text.slice(edit.span.start + edit.span.length),
        content,
      );
    if (result !== content) {
      fs.writeFileSync(filePath, result);
    }
  } finally {
    service.dispose();
  }
}

/**
 * Merges duplicate imports and removes unused ones in every TypeScript file in
 * a directory, including files in nested directories such as `apis/`.
 *
 * @param directory - Absolute path to the directory to process
 */
export function organizeImportsInDirectory(directory: string): void {
  organizeImportsWith(
    requireProjectTool('typescript').require<TypeScriptModule>('typescript'),
    directory,
  );
}

function organizeImportsWith(ts: TypeScriptModule, directory: string): void {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      organizeImportsWith(ts, entryPath);
    } else if (entry.name.endsWith('.ts')) {
      organizeFileImports(ts, entryPath);
    }
  }
}
