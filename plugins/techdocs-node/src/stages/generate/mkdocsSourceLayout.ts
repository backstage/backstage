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

import fs from 'fs-extra';
import path from 'node:path';
import yaml from 'js-yaml';
import { Minimatch } from 'minimatch';
import { MKDOCS_SCHEMA } from './helpers';
import type { GeneratorSourceLayout } from '@backstage/plugin-techdocs-node';

/**
 * Patterns that `exclude_docs` applies by default, in addition to dotfiles,
 * which source storage always leaves out.
 */
const DEFAULT_EXCLUDE_DOCS = '/templates/';

type GitignoreRule = {
  negate: boolean;
  dirOnly: boolean;
  matchers: Minimatch[];
};

/**
 * Converts gitignore-style lines, as used by the `exclude_docs` and
 * `draft_docs` options, into match rules relative to the docs directory.
 */
function parseGitignoreRules(spec: string): GitignoreRule[] {
  const rules: GitignoreRule[] = [];
  for (const rawLine of spec.split('\n')) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const negate = line.startsWith('!');
    if (negate) {
      line = line.slice(1);
    }
    const dirOnly = line.endsWith('/');
    line = line.replace(/\/+$/, '');
    const anchored = line.includes('/');
    line = line.replace(/^\/+/, '');
    if (!line) {
      continue;
    }
    const pattern = anchored ? line : `**/${line}`;
    const opts = { dot: true };
    rules.push({
      negate,
      dirOnly,
      matchers: [
        new Minimatch(pattern, opts),
        new Minimatch(`${pattern}/**`, opts),
      ],
    });
  }
  return rules;
}

function matchesGitignoreRules(
  rules: GitignoreRule[],
  relPath: string,
  isDir: boolean,
): boolean {
  let excluded = false;
  for (const rule of rules) {
    const [self, contents] = rule.matchers;
    const matched =
      contents.match(relPath) ||
      ((!rule.dirOnly || isDir) && self.match(relPath));
    if (matched) {
      excluded = !rule.negate;
    }
  }
  return excluded;
}

async function readMkdocsConfig(
  inputDir: string,
): Promise<Record<string, unknown> | undefined> {
  for (const name of ['mkdocs.yaml', 'mkdocs.yml']) {
    const file = path.join(inputDir, name);
    if (await fs.pathExists(file)) {
      const content = await fs.readFile(file, 'utf8');
      const parsed = yaml.load(content, { schema: MKDOCS_SCHEMA });
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, unknown>)
        : undefined;
    }
  }
  return undefined;
}

/**
 * Describes the sources of a site built from `mkdocs.yml`, for engines such
 * as MkDocs and Zensical that read it. The docs directory comes from
 * `docs_dir`, and the exclusion check matches what `exclude_docs` and
 * `draft_docs` leave out of the built site.
 *
 * @alpha
 */
export async function getMkdocsSourceLayout(
  inputDir: string,
): Promise<GeneratorSourceLayout> {
  const config = await readMkdocsConfig(inputDir);
  const option = (key: string) =>
    typeof config?.[key] === 'string' ? (config[key] as string) : '';

  // The engines evaluate `exclude_docs` and `draft_docs` independently, so a
  // negation in one must not re-include a file that the other leaves out.
  // The defaults share a rule list with `exclude_docs`, which can re-include
  // them with a negation.
  const ruleSets = [
    parseGitignoreRules(
      [DEFAULT_EXCLUDE_DOCS, option('exclude_docs')].join('\n'),
    ),
    parseGitignoreRules(option('draft_docs')),
  ];

  return {
    docsDir: option('docs_dir') || 'docs',
    isExcluded: relPath =>
      ruleSets.some(rules => matchesGitignoreRules(rules, relPath, false)),
  };
}
