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
import { compareInstalledCopies, type GitRunner } from './skillContent';
import type { SkillsInvocation } from './runSkills';

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

describe('compareInstalledCopies', () => {
  let root: string;
  const savedEnv = { ...process.env };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-content-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
    process.env = { ...savedEnv };
  });

  const invocation = (
    overrides: Partial<SkillsInvocation> = {},
  ): SkillsInvocation => ({
    ref: 'airesource:default/a',
    source: 'https://github.com/acme/one/tree/v1/skills/a',
    agents: ['claude-code', 'codex', 'unknown-agent'],
    global: false,
    env: {},
    ...overrides,
  });

  // A git runner that checks out the skill from a fixed set of files.
  const fakeGit = (files: Record<string, string>) => {
    const calls: { args: string[]; env: NodeJS.ProcessEnv }[] = [];
    const git: GitRunner = async (args, env, cwd) => {
      calls.push({ args, env });
      if (args[0] === 'checkout') {
        for (const [name, content] of Object.entries(files)) {
          write(path.join(cwd, 'skills/a', name), content);
        }
      }
    };
    return { git, calls };
  };

  it('fetches the skill at its ref and reports each agent as ok, differs or missing', async () => {
    const files = {
      'SKILL.md': '---\nname: "My Skill"\n---\nBody\n',
      'refs/one.md': 'one',
      'metadata.json': 'ignored',
    };
    const { git, calls } = fakeGit(files);
    // The name in the front matter names the folder, and the copy of
    // metadata.json is not installed.
    write(
      path.join(root, '.claude/skills/my-skill/SKILL.md'),
      files['SKILL.md'],
    );
    write(path.join(root, '.claude/skills/my-skill/refs/one.md'), 'one');
    write(
      path.join(root, '.agents/skills/my-skill/SKILL.md'),
      files['SKILL.md'],
    );
    write(path.join(root, '.agents/skills/my-skill/refs/one.md'), 'old');

    await expect(
      compareInstalledCopies(invocation(), root, git),
    ).resolves.toEqual({
      'claude-code': 'ok',
      codex: 'differs',
      'unknown-agent': 'missing',
    });

    expect(calls.map(c => c.args)).toEqual([
      ['init', '-q'],
      [
        'fetch',
        '-q',
        '--depth',
        '1',
        '--',
        'https://github.com/acme/one',
        'v1',
      ],
      ['checkout', '-q', 'FETCH_HEAD', '--', ':(literal)skills/a'],
    ]);
    expect(calls[0].env.GIT_TERMINAL_PROMPT).toBe('0');
  });

  it('detects extra and removed files', async () => {
    const files = { 'SKILL.md': '---\nname: a\n---\n' };
    const { git } = fakeGit(files);
    write(path.join(root, '.claude/skills/a/SKILL.md'), files['SKILL.md']);
    write(path.join(root, '.claude/skills/a/extra.md'), 'extra');

    await expect(
      compareInstalledCopies(
        invocation({ agents: ['claude-code'] }),
        root,
        git,
      ),
    ).resolves.toEqual({ 'claude-code': 'differs' });
  });

  it('compares a local source in place without fetching', async () => {
    const local = path.join(root, 'local-skill');
    write(path.join(local, 'SKILL.md'), '---\nname: local\n---\n');
    write(
      path.join(root, '.claude/skills/local/SKILL.md'),
      '---\nname: local\n---\n',
    );
    const git = jest.fn();

    await expect(
      compareInstalledCopies(
        invocation({ source: local, agents: ['claude-code', 'codex'] }),
        root,
        git,
      ),
    ).resolves.toEqual({ 'claude-code': 'ok', codex: 'missing' });
    expect(git).not.toHaveBeenCalled();
  });

  it('fails clearly when the source cannot be fetched, and cleans up', async () => {
    const created: string[] = [];
    const git: GitRunner = async (_args, _env, cwd) => {
      created.push(cwd);
      throw new Error('Could not resolve host: github.com');
    };

    await expect(
      compareInstalledCopies(invocation(), root, git),
    ).rejects.toThrow(
      /Could not fetch https:\/\/github.com\/acme\/one at v1.*network connection.*Could not resolve host/,
    );
    expect(fs.existsSync(created[0])).toBe(false);
  });

  it('only sends tokens to github.com or to the host that the user set', async () => {
    process.env.GH_TOKEN = 'secret';
    process.env.GITHUB_ENTERPRISE_TOKEN = 'other';
    delete process.env.GH_HOST;
    const files = { 'SKILL.md': '---\nname: a\n---\n' };
    const header = async (inv: SkillsInvocation) => {
      const { git, calls } = fakeGit(files);
      await compareInstalledCopies(inv, root, git);
      return calls[0].env;
    };

    const github = await header(invocation());
    expect(github.GIT_CONFIG_KEY_0).toBe(
      'http.https://github.com/.extraheader',
    );
    expect(github.GIT_CONFIG_VALUE_0).toContain(
      Buffer.from('x-access-token:secret').toString('base64'),
    );

    const gitlab = await header(
      invocation({ source: 'https://gitlab.com/acme/one/-/tree/v1/skills/a' }),
    );
    expect(gitlab.GIT_CONFIG_COUNT).toBeUndefined();

    const fromCatalog = await header(
      invocation({
        source: 'https://ghe.example.com/acme/one/tree/v1/skills/a',
        env: { GH_HOST: 'ghe.example.com' },
      }),
    );
    expect(fromCatalog.GIT_CONFIG_COUNT).toBeUndefined();
    expect(fromCatalog.GH_TOKEN).toBeUndefined();

    process.env.GH_HOST = 'ghe.example.com';
    const chosen = await header(
      invocation({
        source: 'https://ghe.example.com/acme/one/tree/v1/skills/a',
        env: { GH_HOST: 'ghe.example.com' },
      }),
    );
    expect(chosen.GIT_CONFIG_KEY_0).toBe(
      'http.https://ghe.example.com/.extraheader',
    );
  });
});
