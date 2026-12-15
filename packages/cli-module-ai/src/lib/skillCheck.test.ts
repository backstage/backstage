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
import { checkSkill, runGit, type GitRunner } from './skillCheck';
import type { SkillsInvocation } from './skillsPlan';

const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

describe('runGit', () => {
  it('reports git timeouts distinctly from normal failures', async () => {
    // Windows cannot execute the extensionless shell script that stands in
    // for git here.
    if (process.platform === 'win32') {
      return;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-git-timeout-'));
    try {
      const git = path.join(dir, 'git');
      fs.writeFileSync(git, '#!/bin/sh\nexec sleep 10\n', { mode: 0o755 });
      await expect(
        runGit(
          ['fetch'],
          { ...process.env, PATH: `${dir}:${process.env.PATH}` },
          dir,
          { timeoutMs: 100 },
        ),
      ).rejects.toThrow('timed out after 0.1s');
      fs.writeFileSync(git, '#!/bin/sh\nexit 3\n', { mode: 0o755 });
      await expect(
        runGit(
          ['fetch'],
          { ...process.env, PATH: `${dir}:${process.env.PATH}` },
          dir,
        ),
      ).rejects.toThrow('exit code 3');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

const COMMIT = '0123456789abcdef0123456789abcdef01234567';

describe('checkSkill', () => {
  let root: string;
  const savedEnv = { ...process.env };

  const setUp = () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-content-'));
  };
  beforeEach(setUp);
  const tearDown = () => {
    fs.rmSync(root, { recursive: true, force: true });
    process.env = { ...savedEnv };
  };
  afterEach(tearDown);
  const resetCase = () => {
    tearDown();
    setUp();
  };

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
      if (args[0] === 'rev-parse') return `${COMMIT}\n`;
      if (args.includes('checkout')) {
        for (const [name, content] of Object.entries(files)) {
          write(path.join(cwd, 'skills/a', name), content);
        }
        setup?.(cwd);
      }
      return undefined;
    };
    return { git, calls };
  };

  it('pins the fetched commit when checking out only the skill directory', async () => {
    const git = (...args: string[]) =>
      execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'user.name', 'Test');
    git('config', 'user.email', 'test@example.com');
    write(
      path.join(root, 'skills/a/SKILL.md'),
      '---\nname: a\ndescription: d\n---\n',
    );
    git('add', 'skills/a/SKILL.md');
    git('-c', 'commit.gpgSign=false', 'commit', '-qm', 'Add skill');
    git('tag', '-a', 'v1', '-m', 'Release');

    // Keep the fetch local but run the same Git commands as a remote install.
    const localGit: GitRunner = (args, env, cwd) =>
      runGit(
        args.map(arg => (arg === 'https://github.com/acme/one' ? root : arg)),
        env,
        cwd,
      );
    await expect(checkSkill(invocation(), localGit)).resolves.toMatchObject({
      commit: git('rev-parse', 'HEAD'),
    });
  });

  it('fetches the skill at its ref, reads local sources in place, and fails clearly when the source cannot be fetched, also over SSH', async () => {
    // fetches the skill at its ref and returns the name and folder it is installed into
    await (async () => {
      const files = {
        'SKILL.md': '---\nname: "My Skill"\ndescription: d\n---\nBody\n',
        'refs/one.md': 'one',
      };
      const { git, calls } = fakeGit(files);

      await expect(checkSkill(invocation(), git)).resolves.toEqual({
        name: 'My Skill',
        folder: 'my-skill',
        commit: COMMIT,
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
        ['rev-parse', '--verify', '--end-of-options', 'FETCH_HEAD^{commit}'],
      ]);
      expect(calls[0].env.GIT_TERMINAL_PROMPT).toBe('0');
    })();

    resetCase();
    // reads a local source in place without fetching
    await (async () => {
      const local = path.join(root, 'local-skill');
      write(
        path.join(local, 'SKILL.md'),
        '---\nname: local\ndescription: d\n---\n',
      );
      const git = jest.fn();

      await expect(
        checkSkill(invocation({ source: local }), git),
      ).resolves.toEqual({ name: 'local', folder: 'local' });
      expect(git).not.toHaveBeenCalled();
    })();

    resetCase();
    // fails clearly when the source cannot be fetched, and cleans up
    await (async () => {
      const created: string[] = [];
      const git: GitRunner = async (_args, _env, cwd) => {
        created.push(cwd);
        throw new Error('Could not resolve host: github.com');
      };

      await expect(checkSkill(invocation(), git)).rejects.toThrow(
        /Could not fetch https:\/\/github.com\/acme\/one at v1.*network connection.*Could not resolve host/,
      );
      expect(fs.existsSync(created[0])).toBe(false);

      // The skill directory must be inside the repository.
      await expect(
        checkSkill(
          invocation({
            source: 'https://github.com/acme/one/tree/v1/skills/..',
          }),
          git,
        ),
      ).rejects.toThrow('is not a skill tree URL');

      // The commit that was fetched must be known, to install from it.
      await expect(
        checkSkill(invocation(), async args =>
          args[0] === 'rev-parse' ? 'not a commit\n' : undefined,
        ),
      ).rejects.toThrow('could not read the commit that was fetched');
    })();

    resetCase();
    // fetches a GitHub repository over SSH when HTTPS is refused, like skills
    await (async () => {
      delete process.env.GIT_SSH_COMMAND;
      const files = { 'SKILL.md': '---\nname: a\ndescription: d\n---\n' };
      const fetched = (source: string, sshFails = false) => {
        const { git, calls } = fakeGit(files);
        const failing: GitRunner = async (args, env, cwd, options) => {
          if (options?.command === 'gh') {
            throw new Error('gh is not logged in');
          }
          const url = args[args.length - 2];
          if (args[0] === 'fetch' && url.startsWith('https:')) {
            throw new Error('remote: Repository not found.');
          }
          if (args[0] === 'fetch' && sshFails) {
            throw new Error('Permission denied (publickey).');
          }
          return git(args, env, cwd, options);
        };
        return {
          calls,
          result: checkSkill(invocation({ source }), failing),
        };
      };

      const github = fetched('https://github.com/acme/one/tree/v1/skills/a');
      await expect(github.result).resolves.toEqual({
        name: 'a',
        folder: 'a',
        commit: COMMIT,
      });
      const ssh = github.calls.find(c =>
        c.args.includes('git@github.com:acme/one.git'),
      );
      expect(ssh?.env.GIT_SSH_COMMAND).toBe('ssh -o BatchMode=yes');

      await expect(
        fetched('https://github.com/acme/one/tree/v1/skills/a', true).result,
      ).rejects.toThrow(
        /Repository not found.*and over SSH: Permission denied/,
      );

      // Other hosts are only fetched over HTTPS.
      await expect(
        fetched('https://gitlab.com/acme/one/-/tree/v1/skills/a').result,
      ).rejects.toThrow('Repository not found');
    })();

    resetCase();
    // clones with the GitHub CLI before SSH when HTTPS is refused, without tokens for a host from the catalog
    await (async () => {
      process.env.GH_TOKEN = 'secret';
      delete process.env.GH_HOST;
      const calls: { args: string[]; env: NodeJS.ProcessEnv; gh: boolean }[] =
        [];
      const runner = (protocol: string, ghWorks = true): GitRunner => {
        return async (args, env, cwd, options) => {
          const gh = options?.command === 'gh';
          calls.push({ args, env, gh });
          if (args[0] === 'rev-parse') return `${COMMIT}\n`;
          if (
            !gh &&
            args[0] === 'fetch' &&
            args[args.length - 2].startsWith('https:')
          ) {
            throw new Error('remote: Repository not found.');
          }
          if (gh && args[0] === 'auth') {
            return `Git operations protocol: ${protocol}`;
          }
          if (gh && !ghWorks) throw new Error('clone failed');
          if (gh && args[0] === 'repo') {
            write(
              path.join(args[3], 'skills/a/SKILL.md'),
              '---\nname: a\ndescription: d\n---\n',
            );
          }
          if (args.includes('checkout')) {
            write(
              path.join(cwd, 'skills/a/SKILL.md'),
              '---\nname: a\ndescription: d\n---\n',
            );
          }
          return '';
        };
      };
      const source = 'https://ghe.acme.com/acme/one/tree/v1/skills/a';

      await expect(
        checkSkill(
          invocation({ source, env: { GH_HOST: 'ghe.acme.com' } }),
          runner('https'),
        ),
      ).resolves.toEqual({ name: 'a', folder: 'a', commit: COMMIT });
      const clone = calls.find(c => c.args[0] === 'repo');
      expect(clone?.args.slice(0, 3)).toEqual([
        'repo',
        'clone',
        'ghe.acme.com/acme/one',
      ]);
      const status = calls.find(c => c.args[0] === 'auth');
      expect(status?.args).toEqual(['auth', 'status', '-h', 'ghe.acme.com']);
      expect(clone?.args.slice(4)).toEqual([
        '--',
        '--depth=1',
        '--branch',
        'v1',
      ]);
      expect(calls.map(call => call.args)).toContainEqual([
        'rev-parse',
        '--verify',
        '--end-of-options',
        'HEAD',
      ]);
      expect(clone?.env.GH_TOKEN).toBeUndefined();
      expect(clone?.env.GH_HOST).toBe('ghe.acme.com');
      expect(
        calls.some(c => c.args.includes('git@ghe.acme.com:acme/one.git')),
      ).toBe(false);

      // Over SSH when that is the protocol of gh.
      calls.length = 0;
      await checkSkill(
        invocation({ source, env: { GH_HOST: 'ghe.acme.com' } }),
        runner('ssh'),
      );
      expect(calls.find(c => c.args[0] === 'repo')?.args[2]).toBe(
        'git@ghe.acme.com:acme/one.git',
      );

      // SSH is tried when the clone fails.
      calls.length = 0;
      await expect(
        checkSkill(
          invocation({ source, env: { GH_HOST: 'ghe.acme.com' } }),
          runner('https', false),
        ),
      ).resolves.toEqual({ name: 'a', folder: 'a', commit: COMMIT });
      expect(
        calls.some(
          c => c.args.includes('git@ghe.acme.com:acme/one.git') && !c.gh,
        ),
      ).toBe(true);
    })();
  });

  it('rejects symlinks that lead outside the skill, and files that are not regular files', async () => {
    // rejects symlinks that lead outside the skill directory
    await (async () => {
      const skillMd = '---\nname: a\ndescription: d\n---\n';
      const fetched = (link: string) =>
        fakeGit({ 'SKILL.md': skillMd }, checkout => {
          write(path.join(checkout, 'skills/other.md'), 'other');
          fs.symlinkSync(link, path.join(checkout, 'skills/a/link'));
        }).git;
      const compare = (git: GitRunner, source?: string) =>
        checkSkill(invocation(source ? { source } : {}), git);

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
    })();

    resetCase();
    // rejects a skill directory that links outside the fetched repository
    await (async () => {
      const outside = path.join(root, 'outside');
      write(
        path.join(outside, 'SKILL.md'),
        '---\nname: a\ndescription: d\n---\n',
      );
      const git: GitRunner = async (args, _env, cwd) => {
        if (args[0] === 'rev-parse') return `${COMMIT}\n`;
        if (args.includes('checkout')) {
          fs.mkdirSync(path.join(cwd, 'skills'), { recursive: true });
          fs.symlinkSync(outside, path.join(cwd, 'skills/a'));
        }
        return undefined;
      };

      await expect(checkSkill(invocation(), git)).rejects.toThrow(
        'outside the fetched repository',
      );
    })();

    resetCase();
    // rejects files that are not regular files, without reading them
    await (async () => {
      // Windows has no named pipes in the file system.
      if (process.platform === 'win32') {
        return;
      }
      const local = path.join(root, 'local');
      write(
        path.join(local, 'SKILL.md'),
        '---\nname: a\ndescription: d\n---\n',
      );
      execFileSync('mkfifo', [path.join(local, 'pipe')]);

      await expect(
        checkSkill(invocation({ source: local }), jest.fn()),
      ).rejects.toThrow(/pipe is not a regular file or a directory/);
    })();
  });

  it('reads the skill name from the front matter and passes no token to git', async () => {
    // reads the skill name from the YAML front matter
    await (async () => {
      const compare = (skillMd: string) =>
        checkSkill(invocation(), fakeGit({ 'SKILL.md': skillMd }).git);

      // Quotes, comments, folded values and CRLF line endings are YAML.
      await expect(
        compare(
          "---\r\nname: 'My Skill' # the name\r\ndescription: >\r\n  a\r\n  b\r\n---\r\n",
        ),
      ).resolves.toMatchObject({ folder: 'my-skill' });
      await expect(
        compare('---\ndescription: "name: other"\nname: plain\n---\n'),
      ).resolves.toMatchObject({ folder: 'plain' });

      // Internal skills are left out by skills unless it is told otherwise.
      await expect(
        compare(
          '---\nname: a\ndescription: d\nmetadata:\n  internal: true\n---\n',
        ),
      ).rejects.toThrow(/metadata\.internal/);
      process.env.INSTALL_INTERNAL_SKILLS = '1';
      await expect(
        compare(
          '---\nname: a\ndescription: d\nmetadata:\n  internal: true\n---\n',
        ),
      ).resolves.toMatchObject({ folder: 'a' });
      delete process.env.INSTALL_INTERNAL_SKILLS;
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
      // Names with line breaks are not matched by skills either.
      await expect(
        compare('---\nname: "My\\nSkill"\ndescription: d\n---\n'),
      ).rejects.toThrow('line breaks or control characters');
    })();

    resetCase();
    // passes no token to git, and keeps tokens from a host that came from the catalog
    await (async () => {
      process.env.GH_TOKEN = 'secret';
      process.env.GITHUB_ENTERPRISE_TOKEN = 'other';
      delete process.env.GH_HOST;
      delete process.env.GIT_CONFIG_COUNT;
      const files = { 'SKILL.md': '---\nname: a\ndescription: d\n---\n' };
      const gitEnv = async (inv: SkillsInvocation) => {
        const { git, calls } = fakeGit(files);
        await checkSkill(inv, git);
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
    })();
  });
});
