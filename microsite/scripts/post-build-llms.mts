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

// Post-processing for the files emitted by docusaurus-plugin-llms during the
// build. Docusaurus runs postBuild hooks concurrently, so this cannot be a
// plugin; it runs after `docusaurus build` completes.
//
// Two things are handled:
// 1. Every generated markdown page under build/docs gets a blockquote near the
//    top pointing agents at /llms.txt.
// 2. The llms.txt table of contents is too large for agent context windows
//    with per-page descriptions included (>100k chars, which fails the size
//    check). Descriptions are dropped, leaving one link per line (~68k).

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = fileURLToPath(new URL('../build', import.meta.url));
const directive =
  '> For the complete documentation index, see [llms.txt](/llms.txt)\n\n';

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap(entry => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

let directiveCount = 0;
for (const file of walk(join(outDir, 'docs'))) {
  if (!file.endsWith('.md')) {
    continue;
  }
  const content = readFileSync(file, 'utf8');
  if (content.includes('](/llms.txt)')) {
    continue;
  }
  const frontMatter = /^---\n[\s\S]*?\n---\n/.exec(content);
  const insertAt = frontMatter ? frontMatter[0].length : 0;
  writeFileSync(
    file,
    content.slice(0, insertAt) + directive + content.slice(insertAt),
  );
  directiveCount += 1;
}

const llmsTxtPath = join(outDir, 'llms.txt');
const llmsTxt = readFileSync(llmsTxtPath, 'utf8');
const trimmed = llmsTxt.replace(/^(- \[[^\]]*\]\([^)]*\)): .*$/gm, '$1');
if (trimmed.length < llmsTxt.length) {
  writeFileSync(llmsTxtPath, trimmed);
}

const MAX_LLMS_TXT_BYTES = 100_000;
if (directiveCount === 0) {
  throw new Error(
    '[post-build-llms] No generated markdown pages found under build/docs; docusaurus-plugin-llms may have changed its output or failed silently',
  );
}
if (trimmed.length > MAX_LLMS_TXT_BYTES) {
  throw new Error(
    `[post-build-llms] llms.txt is ${trimmed.length} bytes after trimming descriptions, over the ${MAX_LLMS_TXT_BYTES} AFDocs limit`,
  );
}

console.log(
  `[post-build-llms] Prepended llms.txt directive to ${directiveCount} markdown pages; llms.txt is ${trimmed.length} bytes`,
);
