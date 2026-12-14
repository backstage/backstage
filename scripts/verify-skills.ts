#!/usr/bin/env node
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
import prettier from 'prettier';
import { parse as parseYaml } from 'yaml';
import {
  resolve as resolvePath,
  join as joinPath,
  relative as relativePath,
} from 'node:path';
import { errorMessage } from './script-utils.ts';

/**
 * This script checks that the agent skills in .agents/skills are consistent:
 * each skill's SKILL.md name matches its directory, and each skill listed in
 * index.json, which are the ones published to backstage.io, has the same
 * description and files as its directory. Unlisted skills are only used
 * within this repository. It also checks that docs/ai/well-known-skills.md
 * lists exactly the published skills.
 *
 * It can be run with a `--fix` flag to automatically fix index.json.
 */

const scriptDir = import.meta.dirname;
const skillsDir = resolvePath(scriptDir, '../.agents/skills');
const indexPath = joinPath(skillsDir, 'index.json');
const docsPath = resolvePath(scriptDir, '../docs/ai/well-known-skills.md');

interface FrontMatter {
  name?: unknown;
  description?: unknown;
}

function readFrontMatter(skillFile: string): FrontMatter {
  const content = fs.readFileSync(skillFile, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    return {};
  }
  const parsed: unknown = parseYaml(match[1]);
  return typeof parsed === 'object' && parsed !== null
    ? (parsed as FrontMatter)
    : {};
}

interface SkillInfo {
  description: string;
  files: string[];
}

interface SkillsIndexEntry {
  name: string;
  description?: string;
  files?: string[];
}

interface SkillsIndex {
  skills: SkillsIndexEntry[];
}

async function main(args: string[]) {
  const shouldFix = args.includes('--fix');
  const errors: string[] = [];
  const fixable: string[] = [];

  const skills = new Map<string, SkillInfo>();
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const name = entry.name;
    const skillFile = joinPath(skillsDir, name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) {
      errors.push(`.agents/skills/${name} has no SKILL.md`);
      continue;
    }
    const frontMatter = readFrontMatter(skillFile);
    if (frontMatter.name !== name || !frontMatter.description) {
      errors.push(
        `.agents/skills/${name}/SKILL.md must have name '${name}' and a description`,
      );
    }
    const files = fs
      .readdirSync(joinPath(skillsDir, name), {
        recursive: true,
        withFileTypes: true,
      })
      .filter(file => file.isFile())
      .map(file =>
        relativePath(
          joinPath(skillsDir, name),
          joinPath(file.parentPath, file.name),
        ).replaceAll('\\', '/'),
      );
    skills.set(name, {
      description: String(frontMatter.description ?? '')
        .replace(/\s+/g, ' ')
        .trim(),
      files: ['SKILL.md', ...files.filter(f => f !== 'SKILL.md').sort()],
    });
  }

  const index = (await fs.readJson(indexPath)) as SkillsIndex;
  index.skills = index.skills.filter(entry => {
    if (skills.has(entry.name)) {
      return true;
    }
    fixable.push(`index.json lists '${entry.name}', which does not exist`);
    return false;
  });
  for (const entry of index.skills) {
    const skill = skills.get(entry.name);
    if (!skill) {
      continue;
    }
    if (entry.description !== skill.description) {
      fixable.push(
        `index.json description for '${entry.name}' does not match its SKILL.md`,
      );
      entry.description = skill.description;
    }
    const files = entry.files ?? [];
    if (
      files.length !== skill.files.length ||
      !skill.files.every(f => files.includes(f))
    ) {
      fixable.push(
        `index.json files for '${entry.name}' do not match its directory`,
      );
      entry.files = skill.files;
    }
  }

  const published = new Set(index.skills.map(entry => entry.name));
  const documented = new Set(
    Array.from(
      fs.readFileSync(docsPath, 'utf8').matchAll(/^- `([^`]+)`:/gm),
      match => match[1],
    ),
  );
  for (const name of published) {
    if (!documented.has(name)) {
      errors.push(`docs/ai/well-known-skills.md does not list '${name}'`);
    }
  }
  for (const name of documented) {
    if (!published.has(name)) {
      errors.push(
        `docs/ai/well-known-skills.md lists '${name}', which is not published`,
      );
    }
  }

  if (shouldFix && fixable.length) {
    await fs.writeFile(
      indexPath,
      await prettier.format(JSON.stringify(index, null, 2), {
        filepath: indexPath,
      }),
    );
  }

  const reported = shouldFix ? errors : [...errors, ...fixable];
  for (const message of reported) {
    console.error(message);
  }
  if (!shouldFix && fixable.length) {
    console.error();
    console.error('Run `node scripts/verify-skills.ts --fix` to fix');
  }
  if (reported.length) {
    process.exit(2);
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
