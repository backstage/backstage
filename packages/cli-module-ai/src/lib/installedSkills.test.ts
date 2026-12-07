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

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  isInstalledForAgents,
  readInstalledSkills,
  recordInstalledSkill,
} from './installedSkills';

describe('installed skills record', () => {
  const invocation = (agents: string[], source: string) => ({
    ref: 'airesource:default/a',
    source,
    agents,
    global: false,
    env: {},
  });

  it('records the source per agent and compares it for every agent of an invocation', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-installed-'));
    try {
      expect(readInstalledSkills(dir)).toEqual({ version: 1, agents: {} });
      for (const malformed of [
        'nope',
        { version: 1, agents: null },
        { version: 1, agents: [] },
        { version: 1, agents: { codex: null } },
        { version: 1, agents: { codex: [] } },
        { version: 2, agents: {} },
      ]) {
        fs.writeFileSync(
          path.join(dir, 'backstage-ai-skills.json'),
          typeof malformed === 'string' ? malformed : JSON.stringify(malformed),
        );
        expect(readInstalledSkills(dir)).toEqual({ version: 1, agents: {} });
      }

      recordInstalledSkill(dir, invocation(['claude-code', 'codex'], 'v1'));
      recordInstalledSkill(dir, invocation(['codex'], 'v2'));

      const record = readInstalledSkills(dir);
      expect(record.agents).toEqual({
        'claude-code': { 'airesource:default/a': 'v1' },
        codex: { 'airesource:default/a': 'v2' },
      });
      expect(isInstalledForAgents(record, invocation(['codex'], 'v2'))).toBe(
        true,
      );
      expect(
        isInstalledForAgents(record, invocation(['claude-code'], 'v2')),
      ).toBe(false);
      expect(
        isInstalledForAgents(
          record,
          invocation(['claude-code', 'codex'], 'v2'),
        ),
      ).toBe(false);
      expect(isInstalledForAgents(record, invocation(['cursor'], 'v2'))).toBe(
        false,
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('replaces a symlink at the record path instead of writing through it', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-installed-link-'));
    try {
      const victim = path.join(dir, 'victim.txt');
      fs.writeFileSync(victim, 'untouched');
      fs.symlinkSync(victim, path.join(dir, 'backstage-ai-skills.json'));

      recordInstalledSkill(dir, invocation(['codex'], 'v1'));

      expect(fs.readFileSync(victim, 'utf8')).toBe('untouched');
      expect(readInstalledSkills(dir).agents).toEqual({
        codex: { 'airesource:default/a': 'v1' },
      });
      expect(fs.readdirSync(dir).sort()).toEqual([
        'backstage-ai-skills.json',
        'victim.txt',
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
