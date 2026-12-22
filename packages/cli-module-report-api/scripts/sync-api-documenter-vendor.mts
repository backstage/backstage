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

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path/posix';
import { fileURLToPath } from 'node:url';

const DOCUMENTER_PACKAGE = '@microsoft/api-documenter';
const SOURCE_DIR = 'documenters';
const SOURCE_MAP_SUBPATH = `lib-esm/${SOURCE_DIR}/MarkdownDocumenter.js.map`;
const OUTPUT_FILE = new URL(
  '../src/lib/api-reports/vendor/MarkdownDocumenter.ts',
  import.meta.url,
);

const MEMBER_NAME = '[A-Za-z_$][\\w$]*';

// The vendored class is subclassed by buildDocs.ts, so the ECMAScript
// `#private` members are rewritten back to the legacy `protected _member`
// form, dropping `readonly` so that the subclass can replace the markdown
// emitter.
function rewritePrivateMembers(source: string): string {
  return source
    .replace(new RegExp(`readonly #(${MEMBER_NAME}):`, 'g'), 'protected _$1:')
    .replace(
      new RegExp(`^([ \\t]*)#(${MEMBER_NAME})\\s*\\(`, 'gm'),
      '$1protected _$2(',
    )
    .replace(new RegExp(`this\\.#(${MEMBER_NAME})`, 'g'), 'this._$1');
}

// Relative import specifiers are rewritten to deep imports of the installed
// package, for example '../nodes/DocTable' becomes
// '@microsoft/api-documenter/lib/nodes/DocTable'.
function rewriteImportSpecifiers(source: string): string {
  return source.replace(
    /from '(\.\.?\/[^']*)'/g,
    (_match, specifier) =>
      `from '${DOCUMENTER_PACKAGE}/lib/${join(SOURCE_DIR, specifier)}'`,
  );
}

const packageJsonUrl = import.meta.resolve(
  `${DOCUMENTER_PACKAGE}/package.json`,
);
const { version } = JSON.parse(readFileSync(new URL(packageJsonUrl), 'utf8'));
if (typeof version !== 'string') {
  throw new Error(`Invalid version in ${DOCUMENTER_PACKAGE}/package.json`);
}

let rawSourceMap: string;
try {
  rawSourceMap = readFileSync(
    new URL(SOURCE_MAP_SUBPATH, packageJsonUrl),
    'utf8',
  );
} catch {
  throw new Error(
    `Missing ${SOURCE_MAP_SUBPATH} in ${DOCUMENTER_PACKAGE}@${version}`,
  );
}
const sourceMap = JSON.parse(rawSourceMap);

const source = sourceMap.sourcesContent?.[0];
if (typeof source !== 'string') {
  throw new Error(`Missing source in ${SOURCE_MAP_SUBPATH}`);
}

const output = rewriteImportSpecifiers(rewritePrivateMembers(source));

const banner = `/*
 * Vendored copy of MarkdownDocumenter from ${DOCUMENTER_PACKAGE}@${version},
 * extracted from the source map. Do not edit. Regenerate with
 * scripts/sync-api-documenter-vendor.mts.
 */
`;

writeFileSync(OUTPUT_FILE, banner + output);
console.log(
  `Wrote ${fileURLToPath(OUTPUT_FILE)} from ${DOCUMENTER_PACKAGE}@${version}`,
);
