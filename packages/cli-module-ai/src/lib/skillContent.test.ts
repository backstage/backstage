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

import { execFileSync } from 'node:child_process';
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

  // A git runner that checks out a fixed set of files into skills/a, and
  // whatever else a test sets up in the checkout.
  const fakeGit = (
    files: Record<string, string>,
    setup?: (checkout: string) => void,
  ) => {
    const calls: { args: string[]; env: NodeJS.ProcessEnv }[] = [];
    const git: GitRunner = async (args, env, cwd) => {
      calls.push({ args, env });
      if (args.includes('checkout')) {
        for (const [name, content] of Object.entries(files)) {
          write(path.join(cwd, 'skills/a', name), content);
        }
        setup?.(cwd);
      }
    };
    return { git, calls };
  };

  it('fetches the skill at its ref and reports each agent as ok, differs or missing', async () => {
    const files = {
      'SKILL.md': '---\nname: "My Skill"\ndescription: d\n---\nBody\n',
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
      name: 'My Skill',
      folder: 'my-skill',
      states: {
        'claude-code': 'ok',
        codex: 'differs',
        'unknown-agent': 'missing',
      },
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
      [
        // LFS files are compared as the pointer files that skills installs.
        '-c',
        'filter.lfs.required=false',
        '-c',
        'filter.lfs.smudge=',
        '-c',
        'filter.lfs.clean=',
        '-c',
        'filter.lfs.process=',
        'checkout',
        '-q',
        'FETCH_HEAD',
        '--',
        ':(literal)skills/a',
      ],
    ]);
    expect(calls[0].env.GIT_TERMINAL_PROMPT).toBe('0');
  });

  it('detects extra and removed files', async () => {
    const files = { 'SKILL.md': '---\nname: a\ndescription: d\n---\n' };
    const { git } = fakeGit(files);
    write(path.join(root, '.claude/skills/a/SKILL.md'), files['SKILL.md']);
    write(path.join(root, '.claude/skills/a/extra.md'), 'extra');

    await expect(
      compareInstalledCopies(
        invocation({ agents: ['claude-code'] }),
        root,
        git,
      ),
    ).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { 'claude-code': 'differs' },
    });
  });

  it('compares a local source in place without fetching', async () => {
    const local = path.join(root, 'local-skill');
    write(
      path.join(local, 'SKILL.md'),
      '---\nname: local\ndescription: d\n---\n',
    );
    write(
      path.join(root, '.claude/skills/local/SKILL.md'),
      '---\nname: local\ndescription: d\n---\n',
    );
    const git = jest.fn();

    await expect(
      compareInstalledCopies(
        invocation({ source: local, agents: ['claude-code', 'codex'] }),
        root,
        git,
      ),
    ).resolves.toEqual({
      name: 'local',
      folder: 'local',
      states: { 'claude-code': 'ok', codex: 'missing' },
    });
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

    // The skill directory must be inside the repository.
    await expect(
      compareInstalledCopies(
        invocation({ source: 'https://github.com/acme/one/tree/v1/skills/..' }),
        root,
        git,
      ),
    ).rejects.toThrow('is not a skill tree URL');
  });

  it('fetches a GitHub repository over SSH when HTTPS is refused, like skills', async () => {
    delete process.env.GIT_SSH_COMMAND;
    const files = { 'SKILL.md': '---\nname: a\ndescription: d\n---\n' };
    write(path.join(root, '.claude/skills/a/SKILL.md'), files['SKILL.md']);
    const fetched = (source: string, sshFails = false) => {
      const { git, calls } = fakeGit(files);
      const failing: GitRunner = async (args, env, cwd) => {
        const url = args[args.length - 2];
        if (args[0] === 'fetch' && url.startsWith('https:')) {
          throw new Error('remote: Repository not found.');
        }
        if (args[0] === 'fetch' && sshFails) {
          throw new Error('Permission denied (publickey).');
        }
        await git(args, env, cwd);
      };
      return {
        calls,
        result: compareInstalledCopies(
          invocation({ source, agents: ['claude-code'] }),
          root,
          failing,
        ),
      };
    };

    const github = fetched('https://github.com/acme/one/tree/v1/skills/a');
    await expect(github.result).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { 'claude-code': 'ok' },
    });
    const ssh = github.calls.find(c =>
      c.args.includes('git@github.com:acme/one.git'),
    );
    expect(ssh?.env.GIT_SSH_COMMAND).toBe('ssh -o BatchMode=yes');

    await expect(
      fetched('https://github.com/acme/one/tree/v1/skills/a', true).result,
    ).rejects.toThrow(/Repository not found.*and over SSH: Permission denied/);

    // Other hosts are only fetched over HTTPS.
    await expect(
      fetched('https://gitlab.com/acme/one/-/tree/v1/skills/a').result,
    ).rejects.toThrow('Repository not found');
  });

  it('compares the content that symlinks point at, as the installer copies it', async () => {
    const skillMd = '---\nname: a\ndescription: d\n---\n';
    const { git } = fakeGit({ 'SKILL.md': skillMd }, checkout => {
      const skill = path.join(checkout, 'skills/a');
      write(path.join(skill, 'docs/guide.md'), 'guide');
      write(path.join(skill, 'docs/refs/one.md'), 'one');
      write(path.join(skill, 'docs/refs/metadata.json'), 'kept');
      fs.symlinkSync('docs/guide.md', path.join(skill, 'guide.md'));
      fs.symlinkSync('docs/refs', path.join(skill, 'refs'));
      fs.symlinkSync('missing.md', path.join(skill, 'broken.md'));
    });
    const installed = path.join(root, '.claude/skills/a');
    write(path.join(installed, 'SKILL.md'), skillMd);
    write(path.join(installed, 'docs/guide.md'), 'guide');
    write(path.join(installed, 'docs/refs/one.md'), 'one');
    write(path.join(installed, 'guide.md'), 'guide');
    write(path.join(installed, 'refs/one.md'), 'one');
    // A linked directory is copied whole, so nothing is left out of it.
    write(path.join(installed, 'refs/metadata.json'), 'kept');
    const compare = () =>
      compareInstalledCopies(
        invocation({ agents: ['claude-code'] }),
        root,
        git,
      );

    await expect(compare()).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { 'claude-code': 'ok' },
    });

    write(path.join(installed, 'guide.md'), 'old guide');
    await expect(compare()).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { 'claude-code': 'differs' },
    });
  });

  it('rejects symlinks that lead outside the skill directory', async () => {
    const skillMd = '---\nname: a\ndescription: d\n---\n';
    const fetched = (link: string) =>
      fakeGit({ 'SKILL.md': skillMd }, checkout => {
        write(path.join(checkout, 'skills/other.md'), 'other');
        fs.symlinkSync(link, path.join(checkout, 'skills/a/link'));
      }).git;
    write(path.join(root, '.claude/skills/a/SKILL.md'), skillMd);
    const compare = (git: GitRunner, source?: string) =>
      compareInstalledCopies(
        invocation({ agents: ['claude-code'], ...(source && { source }) }),
        root,
        git,
      );

    await expect(compare(fetched('../other.md'))).rejects.toThrow(
      /link links to .*other\.md, outside the skill directory/,
    );
    // Also when the target does not exist.
    await expect(compare(fetched('/nonexistent/secret'))).rejects.toThrow(
      'outside the skill directory',
    );
    // And for a local source.
    const local = path.join(root, 'local');
    write(path.join(local, 'SKILL.md'), skillMd);
    fs.symlinkSync(os.homedir(), path.join(local, 'home'));
    await expect(compare(jest.fn(), local)).rejects.toThrow(
      'outside the skill directory',
    );
  });

  it('rejects a skill directory that links outside the fetched repository', async () => {
    const outside = path.join(root, 'outside');
    write(
      path.join(outside, 'SKILL.md'),
      '---\nname: a\ndescription: d\n---\n',
    );
    const git: GitRunner = async (args, _env, cwd) => {
      if (args.includes('checkout')) {
        fs.mkdirSync(path.join(cwd, 'skills'), { recursive: true });
        fs.symlinkSync(outside, path.join(cwd, 'skills/a'));
      }
    };

    await expect(
      compareInstalledCopies(
        invocation({ agents: ['claude-code'] }),
        root,
        git,
      ),
    ).rejects.toThrow('outside the fetched repository');
  });

  it('rejects files that are not regular files, without reading them', async () => {
    // Windows has no named pipes in the file system.
    if (process.platform === 'win32') {
      return;
    }
    const local = path.join(root, 'local');
    write(path.join(local, 'SKILL.md'), '---\nname: a\ndescription: d\n---\n');
    execFileSync('mkfifo', [path.join(local, 'pipe')]);

    await expect(
      compareInstalledCopies(
        invocation({ source: local, agents: ['claude-code'] }),
        root,
        jest.fn(),
      ),
    ).rejects.toThrow(/pipe is not a regular file or a directory/);
  });

  it('reads the skill name from the YAML front matter', async () => {
    const compare = (skillMd: string) =>
      compareInstalledCopies(
        invocation({ agents: ['claude-code'] }),
        root,
        fakeGit({ 'SKILL.md': skillMd }).git,
      );

    // Quotes, comments, folded values and CRLF line endings are YAML.
    await expect(
      compare(
        "---\r\nname: 'My Skill' # the name\r\ndescription: >\r\n  a\r\n  b\r\n---\r\n",
      ),
    ).resolves.toMatchObject({ folder: 'my-skill' });
    await expect(
      compare('---\ndescription: "name: other"\nname: plain\n---\n'),
    ).resolves.toMatchObject({ folder: 'plain' });

    await expect(compare('---\ndescription: x\n---\n')).rejects.toThrow(
      'has no name in its front matter',
    );
    await expect(compare('---\nname: 42\n---\n')).rejects.toThrow(
      'has no name in its front matter',
    );
    await expect(compare('# No front matter\n')).rejects.toThrow(
      'has no name in its front matter',
    );
    await expect(compare('---\nname: [oops\n---\n')).rejects.toThrow(
      'has invalid YAML in its front matter',
    );
    // Without a description, skills would install the skills that it finds
    // in the folders below instead, so the skill is rejected.
    await expect(compare('---\nname: a\n---\n')).rejects.toThrow(
      'has no description in its front matter',
    );
    await expect(
      compare('---\nname: a\ndescription: "  "\n---\n'),
    ).rejects.toThrow('has no description in its front matter');
    // skills add --skill cannot take these names.
    await expect(
      compare('---\nname: -a\ndescription: d\n---\n'),
    ).rejects.toThrow('which skills cannot select');
    await expect(
      compare('---\nname: "*"\ndescription: d\n---\n'),
    ).rejects.toThrow('which skills cannot select');
  });

  it('checks only the source without a root directory', async () => {
    const { git } = fakeGit({
      'SKILL.md': '---\nname: A\ndescription: d\n---\n',
    });
    await expect(
      compareInstalledCopies(
        invocation({ agents: ['claude-code', 'codex'] }),
        undefined,
        git,
      ),
    ).resolves.toEqual({ name: 'A', folder: 'a', states: {} });
  });

  it('compares the SKILL.md of eve by what follows the front matter', async () => {
    const files = {
      'SKILL.md': '---\nname: a\ndescription: d\nextra: x\n---\n\nBody\n',
      'guide.md': 'one',
    };
    const { git } = fakeGit(files);
    // skills keeps the supported front matter fields for eve only.
    const rewritten = '---\nname: a\ndescription: d\n---\nBody\n';
    for (const dir of ['agent/skills', '.claude/skills']) {
      write(path.join(root, dir, 'a/SKILL.md'), rewritten);
      write(path.join(root, dir, 'a/guide.md'), 'one');
    }
    const compare = () =>
      compareInstalledCopies(
        invocation({ agents: ['eve', 'claude-code'] }),
        root,
        git,
      );

    await expect(compare()).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { eve: 'ok', 'claude-code': 'differs' },
    });

    // A change to the instructions, to other files, or a missing SKILL.md
    // is a difference.
    const eveDir = path.join(root, 'agent/skills/a');
    // So is a change to a field that eve keeps.
    write(
      path.join(eveDir, 'SKILL.md'),
      '---\nname: a\ndescription: new\n---\nBody\n',
    );
    await expect(compare()).resolves.toMatchObject({
      states: { eve: 'differs' },
    });
    write(path.join(eveDir, 'SKILL.md'), rewritten);
    write(
      path.join(eveDir, 'SKILL.md'),
      '---\nname: a\ndescription: d\n---\nOther\n',
    );
    await expect(compare()).resolves.toMatchObject({
      states: { eve: 'differs' },
    });
    write(path.join(eveDir, 'SKILL.md'), rewritten);
    write(path.join(eveDir, 'guide.md'), 'two');
    await expect(compare()).resolves.toMatchObject({
      states: { eve: 'differs' },
    });
    write(path.join(eveDir, 'guide.md'), 'one');
    fs.rmSync(path.join(eveDir, 'SKILL.md'));
    await expect(compare()).resolves.toMatchObject({
      states: { eve: 'differs' },
    });
  });

  it('detects a change to the executable bits of a file', async () => {
    // Windows has no executable bits.
    if (process.platform === 'win32') {
      return;
    }
    const files = {
      'SKILL.md': '---\nname: a\ndescription: d\n---\n',
      'run.sh': 'echo',
    };
    const { git } = fakeGit(files, checkout =>
      fs.chmodSync(path.join(checkout, 'skills/a/run.sh'), 0o755),
    );
    const installed = path.join(root, '.claude/skills/a');
    write(path.join(installed, 'SKILL.md'), files['SKILL.md']);
    write(path.join(installed, 'run.sh'), files['run.sh']);
    fs.chmodSync(path.join(installed, 'run.sh'), 0o644);
    const compare = () =>
      compareInstalledCopies(
        invocation({ agents: ['claude-code'] }),
        root,
        git,
      );

    await expect(compare()).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { 'claude-code': 'differs' },
    });

    fs.chmodSync(path.join(installed, 'run.sh'), 0o755);
    await expect(compare()).resolves.toEqual({
      name: 'a',
      folder: 'a',
      states: { 'claude-code': 'ok' },
    });
  });

  it('passes no token to git, and keeps tokens from a host that came from the catalog', async () => {
    process.env.GH_TOKEN = 'secret';
    process.env.GITHUB_ENTERPRISE_TOKEN = 'other';
    delete process.env.GH_HOST;
    delete process.env.GIT_CONFIG_COUNT;
    const files = { 'SKILL.md': '---\nname: a\ndescription: d\n---\n' };
    const gitEnv = async (inv: SkillsInvocation) => {
      const { git, calls } = fakeGit(files);
      await compareInstalledCopies(inv, root, git);
      return calls[0].env;
    };

    const github = await gitEnv(invocation());
    expect(github.GIT_CONFIG_COUNT).toBeUndefined();
    expect(
      Object.keys(github).filter(name => name.startsWith('GIT_CONFIG_')),
    ).toEqual([]);

    const fromCatalog = await gitEnv(
      invocation({
        source: 'https://ghe.example.com/acme/one/tree/v1/skills/a',
        env: { GH_HOST: 'ghe.example.com' },
      }),
    );
    expect(fromCatalog.GIT_CONFIG_COUNT).toBeUndefined();
    expect(fromCatalog.GH_TOKEN).toBeUndefined();
    expect(fromCatalog.GITHUB_ENTERPRISE_TOKEN).toBeUndefined();
    expect(fromCatalog.GIT_TERMINAL_PROMPT).toBe('0');
  });
});
