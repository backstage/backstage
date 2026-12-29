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

import type { CliCommandContext } from '@backstage/cli-node';

const mockResolveSelection = jest.fn();
const mockRunner = jest.fn();
const mockGetRepoRoot = jest.fn();
const mockCreateRunner = jest.fn();
const mockCheck = jest.fn();

jest.mock('cleye', () => ({
  cli: jest.fn().mockReturnValue({ flags: {} }),
}));
jest.mock('../lib/resolveContext', () => ({
  resolveSelection: (...args: unknown[]) => mockResolveSelection(...args),
}));
jest.mock('../lib/gitRemote', () => ({
  ...jest.requireActual('../lib/gitRemote'),
  getRepoRoot: (...args: unknown[]) => mockGetRepoRoot(...args),
}));
jest.mock('../lib/skillCheck', () => ({
  checkSkill: (...args: unknown[]) => mockCheck(...args),
}));
jest.mock('../lib/skillsRunner', () => ({
  ...jest.requireActual('../lib/skillsRunner'),
  createSkillsRunner: (...args: unknown[]) => {
    mockCreateRunner(...args);
    return mockRunner;
  },
}));

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import skillsSync from './skillsSync';
import { cli } from 'cleye';

const mockCli = cli as jest.MockedFunction<typeof cli>;
const ctx = (args: string[]): CliCommandContext =>
  ({
    args,
    info: { name: 'ai skills sync', usage: 'backstage-cli ai skills sync' },
  } as unknown as CliCommandContext);

const url = (repo: string, name: string) =>
  `https://github.com/acme/${repo}/tree/main/skills/${name}`;
const decision = (
  name: string,
  repo: string,
  status: 'selected' | 'skipped',
) => ({
  ref: `airesource:default/${name}`,
  name,
  status,
  via: 'scope',
  reason:
    status === 'selected'
      ? 'owned by group:default/a'
      : 'outside the component scope',
  ...(status === 'selected'
    ? {
        source: {
          repoUrl: `https://github.com/acme/${repo}`,
          ref: 'main',
          installUrl: url(repo, name),
        },
      }
    : {}),
});
const selection = (decisions: unknown[]) => ({
  context: {},
  agents: ['claude-code'],
  decisions,
});

describe('ai skills sync', () => {
  let stdoutSpy: jest.SpiedFunction<typeof process.stdout.write>;
  let stderrSpy: jest.SpiedFunction<typeof process.stderr.write>;

  const setUp = () => {
    jest.clearAllMocks();
    mockCheck.mockImplementation(async (invocation: { ref: string }) => ({
      name: invocation.ref.split('/').pop(),
      folder: invocation.ref.split('/').pop(),
    }));
    stdoutSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    stderrSpy = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);
  };
  beforeEach(setUp);
  const tearDown = () => {
    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
  };
  afterEach(tearDown);
  const resetCase = () => {
    tearDown();
    setUp();
  };
  const out = () => stdoutSpy.mock.calls.map(c => c[0]).join('');
  const err = () => stderrSpy.mock.calls.map(c => c[0]).join('');

  it('installs the selected skills, with explicit agents, local sources, and a dry run, and reports skipped skills', async () => {
    // runs one skills add per skill, even within one repository, with explicit agents and reports skipped skills
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], global: true, entity: 'svc' },
      });
      mockResolveSelection.mockResolvedValue(
        selection([
          decision('a', 'one', 'selected'),
          decision('b', 'one', 'selected'),
          decision('c', 'two', 'skipped'),
        ]),
      );
      mockRunner.mockResolvedValue(0);

      await skillsSync(ctx([]));

      expect(mockResolveSelection).toHaveBeenCalledWith({
        entity: 'svc',
        instance: undefined,
        agents: ['claude-code'],
        allowFileSources: false,
      });
      expect(mockRunner.mock.calls).toEqual([
        [
          [
            'add',
            url('one', 'a'),
            '-a',
            'claude-code',
            '--skill',
            'a',
            '-y',
            '--copy',
            '--json',
            '-g',
          ],
          {},
          undefined,
        ],
        [
          [
            'add',
            url('one', 'b'),
            '-a',
            'claude-code',
            '--skill',
            'b',
            '-y',
            '--copy',
            '--json',
            '-g',
          ],
          {},
          undefined,
        ],
      ]);
      expect(out()).toContain('Syncing 2 skill(s)');
      expect(out()).toMatch(/✔ a\n\s+✔ b/);
      expect(out()).toContain('Installed 2 skill(s) into claude-code');
      // Global installs do not depend on the project, so git is not consulted,
      // but each skill is still fetched and checked, and no lock is taken.
      expect(mockGetRepoRoot).not.toHaveBeenCalled();
      expect(mockCheck.mock.calls.map(([inv]) => inv.ref)).toEqual([
        'airesource:default/a',
        'airesource:default/b',
      ]);
      expect(err()).toMatch(
        /Skipped airesource:default\/c.*outside the component scope/,
      );
    })();

    resetCase();
    // prints commands without running them for --dry-run
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['codex'], 'dry-run': true },
      });
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      await skillsSync(ctx([]));
      expect(mockRunner).not.toHaveBeenCalled();
      expect(out()).toContain(
        `skills add ${url(
          'one',
          'a',
        )} -a codex --skill '<name from SKILL.md>' -y --copy --json`,
      );
    })();

    resetCase();
    // passes --allow-file-sources to the selection and prints local paths in a dry run
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({
        flags: {
          agent: ['codex'],
          'dry-run': true,
          'allow-file-sources': true,
        },
      });
      mockResolveSelection.mockResolvedValue(
        selection([
          {
            ...decision('a', 'one', 'selected'),
            source: {
              repoUrl: '/skills/a',
              ref: '',
              installUrl: '/skills/a',
              localPath: '/skills/a',
            },
          },
        ]),
      );
      await skillsSync(ctx([]));
      expect(mockResolveSelection).toHaveBeenCalledWith(
        expect.objectContaining({ allowFileSources: true }),
      );
      expect(out()).toContain(
        "skills add /skills/a -a codex --skill '<name from SKILL.md>' -y --copy --json",
      );
    })();

    resetCase();
    // does nothing and succeeds when no skill is installable
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
      mockResolveSelection.mockResolvedValue(
        selection([decision('c', 'two', 'skipped')]),
      );
      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      expect(mockRunner).not.toHaveBeenCalled();
      expect(out()).toMatch(/No applicable skills/);
      expect(err()).toMatch(/Skipped airesource:default\/c/);
    })();
  });

  it('trusts the lock file per agent, checks only pending skills, and rejects collisions or failed checks', async () => {
    // continues after a failing skill and fails at the end naming it
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
      mockResolveSelection.mockResolvedValue(
        selection([
          decision('a', 'one', 'selected'),
          decision('b', 'two', 'selected'),
        ]),
      );
      mockRunner.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
      await expect(skillsSync(ctx([]))).rejects.toThrow(
        /airesource:default\/a/,
      );
      expect(mockRunner).toHaveBeenCalledTimes(2);
    })();

    resetCase();
    // trusts the lock file, installing only into the agents that miss a skill, and does not fetch skills that are up to date
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code', 'codex'] },
      });
      mockResolveSelection.mockResolvedValue(
        selection([
          decision('a', 'one', 'selected'),
          decision('b', 'two', 'selected'),
        ]),
      );
      // Both skills are recorded in the lock file and present for both agents.
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-stale-'));
      const skills: Record<string, object> = {};
      for (const [name, repo] of [
        ['a', 'one'],
        ['b', 'two'],
      ]) {
        skills[name] = {
          source: `acme/${repo}`,
          ref: 'main',
          sourceType: 'github',
          skillPath: `skills/${name}/SKILL.md`,
        };
        // The skill a is missing from the skills directory of codex.
        for (const dir of ['.claude/skills', '.agents/skills']) {
          if (name === 'a' && dir === '.agents/skills') continue;
          fs.mkdirSync(path.join(root, dir, name), { recursive: true });
          fs.writeFileSync(path.join(root, dir, name, 'SKILL.md'), '');
        }
      }
      fs.writeFileSync(
        path.join(root, 'skills-lock.json'),
        JSON.stringify({ version: 1, skills }),
      );
      mockGetRepoRoot.mockResolvedValue(root);
      mockRunner.mockResolvedValue(0);
      mockCheck.mockResolvedValue({ name: 'A', folder: 'a' });
      await skillsSync(ctx([]));

      // Only the skill that is installed is fetched and checked.
      expect(mockCheck).toHaveBeenCalledTimes(1);
      expect(mockCheck).toHaveBeenCalledWith(
        expect.objectContaining({ source: url('one', 'a') }),
      );
      expect(mockRunner).toHaveBeenCalledTimes(1);
      expect(mockRunner.mock.calls[0][0]).toEqual([
        'add',
        url('one', 'a'),
        '-a',
        'codex',
        '--skill',
        'A',
        '-y',
        '--copy',
        '--json',
      ]);
      expect(out()).toMatch(/b\s+up to date/);
      expect(out()).toContain('Installed 1 skill(s)');

      mockRunner.mockClear();
      mockCheck.mockClear();
      fs.mkdirSync(path.join(root, '.agents/skills/a'), { recursive: true });
      fs.writeFileSync(path.join(root, '.agents/skills/a/SKILL.md'), '');
      await skillsSync(ctx([]));
      expect(mockCheck).not.toHaveBeenCalled();
      expect(mockRunner).not.toHaveBeenCalled();
      expect(out()).toContain('All 2 skill(s) are up to date.');
      fs.rmSync(root, { recursive: true, force: true });
    })();

    resetCase();
    // installs nothing when two skills have the same name
    await (async () => {
      // Both skills are named "shared" in their SKILL.md.
      mockCheck.mockResolvedValue({ name: 'shared', folder: 'shared' });
      mockResolveSelection.mockResolvedValue(
        selection([
          { ...decision('a', 'one', 'selected'), agents: ['claude-code'] },
          { ...decision('b', 'two', 'selected'), agents: ['codex'] },
        ]),
      );

      // Separate skills directories do not help, in a project or globally,
      // because skills records skills by name.
      for (const global of [false, true]) {
        (mockCli as jest.Mock).mockReturnValue({
          flags: { agent: ['claude-code', 'codex'], global },
        });
        await expect(skillsSync(ctx([]))).rejects.toThrow(
          /airesource:default\/a and airesource:default\/b are both installed as "shared".*distinct name/,
        );
      }
      expect(mockRunner).not.toHaveBeenCalled();
    })();

    resetCase();
    // installs a skill again when the lock file does not record it from its source
    await (async () => {
      const root = fs.mkdtempSync(
        path.join(os.tmpdir(), 'ai-sync-lock-entry-'),
      );
      try {
        mockGetRepoRoot.mockResolvedValue(root);
        const skillMd = path.join(root, '.claude', 'skills', 'a', 'SKILL.md');
        fs.mkdirSync(path.dirname(skillMd), { recursive: true });
        fs.writeFileSync(skillMd, '---\nname: a\ndescription: d\n---\n');
        const writeLock = (ref: string) =>
          fs.writeFileSync(
            path.join(root, 'skills-lock.json'),
            JSON.stringify({
              version: 1,
              skills: {
                a: {
                  source: 'acme/one',
                  ref,
                  sourceType: 'github',
                  skillPath: 'skills/a/SKILL.md',
                },
              },
            }),
          );
        (mockCli as jest.Mock).mockReturnValue({
          flags: { agent: ['claude-code'] },
        });
        mockResolveSelection.mockResolvedValue(
          selection([decision('a', 'one', 'selected')]),
        );
        mockRunner.mockResolvedValue(0);

        // The folder is present, but the lock records the skill at another ref.
        writeLock('v1');
        await skillsSync(ctx([]));
        expect(mockRunner).toHaveBeenCalledTimes(1);

        mockRunner.mockClear();
        writeLock('main');
        await skillsSync(ctx([]));
        expect(mockRunner).not.toHaveBeenCalled();
        expect(out()).toContain('All 1 skill(s) are up to date.');
      } finally {
        fs.rmSync(root, { recursive: true, force: true });
      }
    })();

    resetCase();
    // skips a skill that cannot be fetched, without installing it, and fails at the end naming it
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      mockCheck.mockRejectedValue(new Error('Could not fetch the repository'));

      await expect(skillsSync(ctx([]))).rejects.toThrow('airesource:default/a');
      expect(err()).toContain('Could not fetch the repository');
      expect(mockRunner).not.toHaveBeenCalled();
    })();

    resetCase();
    // escapes control characters in the error of a skill that cannot be fetched
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      mockCheck.mockRejectedValue(new Error('Could not fetch \u001b[2Jref'));

      await expect(skillsSync(ctx([]))).rejects.toThrow('airesource:default/a');
      expect(err()).toContain('Could not fetch \\x1b[2Jref');
    })();
  });

  it('runs from the repository root and requires a supported Node.js version', async () => {
    // runs project installs from the repository root and falls back to the current directory outside a repository
    await (async () => {
      (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      mockRunner.mockResolvedValue(0);

      mockGetRepoRoot.mockResolvedValueOnce('/work/repo');
      await skillsSync(ctx([]));
      expect(mockRunner).toHaveBeenLastCalledWith(
        expect.any(Array),
        {},
        '/work/repo',
        undefined,
      );

      mockGetRepoRoot.mockResolvedValueOnce(undefined);
      await skillsSync(ctx([]));
      expect(mockRunner).toHaveBeenLastCalledWith(
        expect.any(Array),
        {},
        undefined,
        undefined,
      );
    })();

    resetCase();
    // fails before running skills on an unsupported Node.js version, but still allows --dry-run
    await (async () => {
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      const original = Object.getOwnPropertyDescriptor(
        process.versions,
        'node',
      )!;
      Object.defineProperty(process.versions, 'node', {
        value: '20.11.0',
        configurable: true,
      });
      try {
        (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
        await expect(skillsSync(ctx([]))).rejects.toThrow(/22\.20\.0/);
        expect(mockRunner).not.toHaveBeenCalled();

        (mockCli as jest.Mock).mockReturnValue({
          flags: { agent: ['codex'], 'dry-run': true },
        });
        await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      } finally {
        Object.defineProperty(process.versions, 'node', original);
      }
    })();
  });

  it('filters a dry run using the lock and continues after failed checks', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-review-'));
    try {
      fs.mkdirSync(path.join(root, '.claude/skills/a'), { recursive: true });
      fs.writeFileSync(path.join(root, '.claude/skills/a/SKILL.md'), '');
      fs.writeFileSync(
        path.join(root, 'skills-lock.json'),
        JSON.stringify({
          version: 1,
          skills: {
            a: {
              source: 'acme/one',
              ref: 'main',
              skillPath: 'skills/a/SKILL.md',
            },
          },
        }),
      );
      mockGetRepoRoot.mockResolvedValue(root);
      mockResolveSelection.mockResolvedValue(
        selection([
          decision('a', 'one', 'selected'),
          decision('b', 'two', 'selected'),
          decision('c', 'three', 'selected'),
        ]),
      );
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], 'dry-run': true },
      });
      await skillsSync(ctx([]));
      expect(out()).not.toContain(url('one', 'a'));
      expect(out()).toContain(url('two', 'b'));
      expect(out()).toContain('--skill');
      expect(out()).toContain('<name from SKILL.md>');
      expect(err()).toContain('resolved after fetching');
      expect(mockCheck).not.toHaveBeenCalled();

      resetCase();
      // says so when a dry run finds nothing to do
      mockGetRepoRoot.mockResolvedValue(root);
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], 'dry-run': true },
      });
      await skillsSync(ctx([]));
      expect(out()).toContain('Everything is up to date.');
      expect(out()).not.toContain('skills add');

      resetCase();
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'] },
      });
      mockGetRepoRoot.mockResolvedValue(root);
      mockResolveSelection.mockResolvedValue(
        selection([
          decision('a', 'one', 'selected'),
          decision('b', 'two', 'selected'),
          decision('c', 'three', 'selected'),
        ]),
      );
      mockCheck.mockImplementation(async (inv: { ref: string }) => {
        if (inv.ref.endsWith('/b')) throw new Error('bad skill');
        return { name: 'c', folder: 'c' };
      });
      mockRunner.mockResolvedValue(0);
      await expect(skillsSync(ctx([]))).rejects.toThrow('airesource:default/b');
      expect(err()).toContain('skipped airesource:default/b: bad skill');
      expect(mockRunner).toHaveBeenCalledTimes(1);
      expect(mockRunner.mock.calls[0][0]).toContain(url('three', 'c'));
      expect(out()).not.toContain('b up to date');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  describe('--hook', () => {
    let repoRoot: string;
    const lockEntry = (name: string, repo: string) => ({
      source: `acme/${repo}`,
      ref: 'main',
      sourceType: 'github',
      skillPath: `skills/${name}/SKILL.md`,
    });

    const installDir = (name: string) => {
      const dir = path.join(repoRoot, '.claude', 'skills', name);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\nname: ${name}\n---\n`);
    };

    const setUpHook = () => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-hook-'));
      mockGetRepoRoot.mockResolvedValue(repoRoot);
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], hook: true },
      });
    };
    beforeEach(setUpHook);
    const tearDownHook = () => {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    };
    afterEach(tearDownHook);
    const resetHookCase = () => {
      tearDownHook();
      tearDown();
      setUp();
      setUpHook();
    };

    it('installs only the missing skills quietly with a single summary line, skips invalid and installed local skills, and prints pending commands for --dry-run', async () => {
      // installs only skills missing from the lock file, quietly, and prints a single summary line
      await (async () => {
        installDir('a');
        fs.writeFileSync(
          path.join(repoRoot, 'skills-lock.json'),
          JSON.stringify({ version: 1, skills: { a: lockEntry('a', 'one') } }),
        );
        mockResolveSelection.mockResolvedValue(
          selection([
            decision('a', 'one', 'selected'),
            decision('b', 'one', 'selected'),
            decision('c', 'two', 'skipped'),
          ]),
        );
        mockRunner.mockResolvedValue(0);

        await expect(skillsSync(ctx([]))).resolves.toBeUndefined();

        expect(mockCreateRunner).toHaveBeenCalledWith(undefined, {
          quiet: true,
        });
        expect(mockRunner.mock.calls).toEqual([
          [
            [
              'add',
              url('one', 'b'),
              '-a',
              'claude-code',
              '--skill',
              'b',
              '-y',
              '--copy',
              '--json',
            ],
            {},
            repoRoot,
            undefined,
          ],
        ]);
        expect(JSON.parse(out())).toEqual({
          hookSpecificOutput: {
            hookEventName: 'SessionStart',
            additionalContext:
              'Backstage: installed 1 skill(s) (b), 1 up to date.',
            reloadSkills: true,
          },
        });
        expect(err()).toBe('');
        // Only the skill that is installed is fetched and checked.
        expect(mockCheck.mock.calls.map(([inv]) => inv.ref)).toEqual([
          'airesource:default/b',
        ]);
      })();

      resetHookCase();
      // checks new skills before installing them, also against installed ones
      await (async () => {
        installDir('a');
        fs.writeFileSync(
          path.join(repoRoot, 'skills-lock.json'),
          JSON.stringify({ version: 1, skills: { a: lockEntry('a', 'one') } }),
        );
        // b has the name "a" in its SKILL.md, so it would replace the installed a.
        mockCheck.mockResolvedValue({ name: 'A', folder: 'a' });
        mockResolveSelection.mockResolvedValue(
          selection([
            decision('a', 'one', 'selected'),
            decision('b', 'one', 'selected'),
          ]),
        );
        mockRunner.mockResolvedValue(0);

        await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
        expect(mockRunner).not.toHaveBeenCalled();
        expect(out()).toBe('');
        expect(err()).toMatch(
          /^Backstage: skills sync skipped: .*airesource:default\/a and airesource:default\/b are both installed as "a"/,
        );

        // A skill that is not a single skill is skipped, and the others are
        // still installed.
        stderrSpy.mockClear();
        mockCheck.mockImplementation(async (invocation: { ref: string }) => {
          if (invocation.ref.endsWith('/b')) {
            throw new Error('SKILL.md has no description in its front matter');
          }
          return { name: 'c', folder: 'c' };
        });
        mockResolveSelection.mockResolvedValue(
          selection([
            decision('a', 'one', 'selected'),
            decision('b', 'one', 'selected'),
            decision('c', 'one', 'selected'),
          ]),
        );
        await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
        expect(mockRunner).toHaveBeenCalledTimes(1);
        expect(mockRunner.mock.calls[0][0]).toContain(url('one', 'c'));
        expect(err()).toBe(
          'Backstage: skipped airesource:default/b: SKILL.md has no description in its front matter\n',
        );
        expect(JSON.parse(out())).toMatchObject({
          hookSpecificOutput: {
            additionalContext:
              'Backstage: installed 1 skill(s) (c), 1 up to date.',
            reloadSkills: true,
          },
        });
      })();

      resetHookCase();
      // only prints the pending commands with --dry-run
      await (async () => {
        (mockCli as jest.Mock).mockReturnValue({
          flags: { agent: ['claude-code'], hook: true, 'dry-run': true },
        });
        mockResolveSelection.mockResolvedValue(
          selection([decision('b', 'one', 'selected')]),
        );

        await expect(skillsSync(ctx([]))).resolves.toBeUndefined();

        expect(mockRunner).not.toHaveBeenCalled();
        expect(out()).toContain(url('one', 'b'));
        // The same placeholder as an interactive dry run, so that a copy-paste
        // does not install every skill under the source.
        expect(out()).toContain("--skill '<name from SKILL.md>'");
        expect(err()).toBe('');

        // the dry run does not need a supported Node.js version
        const original = Object.getOwnPropertyDescriptor(
          process.versions,
          'node',
        )!;
        Object.defineProperty(process.versions, 'node', {
          value: '20.11.0',
          configurable: true,
        });
        try {
          await skillsSync(ctx([]));
        } finally {
          Object.defineProperty(process.versions, 'node', original);
        }
        expect(err()).toBe('');
      })();

      resetHookCase();
      // skips an already installed local source
      await (async () => {
        const skillDir = fs.mkdtempSync(
          path.join(os.tmpdir(), 'ai-local-src-'),
        );
        const real = fs.realpathSync(skillDir);
        fs.writeFileSync(
          path.join(repoRoot, 'skills-lock.json'),
          JSON.stringify({
            version: 1,
            skills: {
              a: {
                source: path.relative(repoRoot, real),
                sourceType: 'local',
              },
            },
          }),
        );
        installDir('a');
        (mockCli as jest.Mock).mockReturnValue({
          flags: {
            agent: ['claude-code'],
            hook: true,
            'allow-file-sources': true,
          },
        });
        mockResolveSelection.mockResolvedValue(
          selection([
            {
              ...decision('a', 'one', 'selected'),
              source: {
                repoUrl: real,
                ref: '',
                installUrl: real,
                localPath: real,
              },
            },
          ]),
        );

        await skillsSync(ctx([]));

        expect(mockRunner).not.toHaveBeenCalled();
        expect(out()).toBe('');
        fs.rmSync(skillDir, { recursive: true, force: true });
      })();

      resetHookCase();
      // prints nothing when every skill is already installed, but reinstalls skills whose folder is missing
      await (async () => {
        installDir('a');
        fs.writeFileSync(
          path.join(repoRoot, 'skills-lock.json'),
          JSON.stringify({ version: 1, skills: { a: lockEntry('a', 'one') } }),
        );
        mockResolveSelection.mockResolvedValue(
          selection([decision('a', 'one', 'selected')]),
        );

        await skillsSync(ctx([]));

        expect(mockRunner).not.toHaveBeenCalled();
        expect(out()).toBe('');
        expect(err()).toBe('');

        // The lock file alone, as after a fresh clone, is not enough.
        fs.rmSync(path.join(repoRoot, '.claude'), { recursive: true });
        mockRunner.mockResolvedValue(0);
        await skillsSync(ctx([]));
        expect(mockRunner).toHaveBeenCalledTimes(1);
        expect(JSON.parse(out())).toMatchObject({
          hookSpecificOutput: {
            additionalContext:
              'Backstage: installed 1 skill(s) (a), 0 up to date.',
            reloadSkills: true,
          },
        });
      })();
    });

    it('exits successfully with one stderr line and no stdout on errors', async () => {
      mockResolveSelection.mockRejectedValue(
        new Error(
          'Not logged in to Backstage: nope.\nRun "backstage-cli auth login".',
        ),
      );
      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      expect(out()).toBe('');
      expect(err().trim().split('\n')).toHaveLength(1);
      expect(err()).toContain('backstage-cli auth login');
      expect(mockRunner).not.toHaveBeenCalled();

      stderrSpy.mockClear();
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );
      mockRunner.mockResolvedValue(1);
      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      expect(out()).toBe('');
      expect(err().trim().split('\n')).toHaveLength(1);
      expect(err()).toContain('airesource:default/a');

      // A SKILL.md that a failed installation left behind is removed, so that
      // the next sync installs the skill again, but one that was there before
      // is kept.
      const skillMd = path.join(repoRoot, '.claude', 'skills', 'a', 'SKILL.md');
      mockRunner.mockImplementation(async () => {
        fs.mkdirSync(path.dirname(skillMd), { recursive: true });
        fs.writeFileSync(skillMd, '---\nname: a\n---\n');
        return 1;
      });
      await skillsSync(ctx([]));
      expect(fs.existsSync(skillMd)).toBe(false);
      fs.mkdirSync(path.dirname(skillMd), { recursive: true });
      fs.writeFileSync(skillMd, 'earlier');
      await skillsSync(ctx([]));
      expect(fs.readFileSync(skillMd, 'utf8')).toBe('---\nname: a\n---\n');
      mockRunner.mockReset();

      stderrSpy.mockClear();
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], hook: true, global: true },
      });
      mockRunner.mockClear();
      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      expect(err()).toContain('--global');
      expect(mockRunner).not.toHaveBeenCalled();
    });
  });
  it('installs the commit that was checked and refuses to write through symlinks', async () => {
    const commit = '0123456789abcdef0123456789abcdef01234567';
    const newRoot = () =>
      fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-safe-'));
    (mockCli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code'] },
    });
    mockResolveSelection.mockResolvedValue(
      selection([decision('a', 'one', 'selected')]),
    );
    mockCheck.mockResolvedValue({ name: 'a', folder: 'a', commit });

    // installs from the checked commit, and records the ref of the catalog again
    await (async () => {
      const root = newRoot();
      mockGetRepoRoot.mockResolvedValue(root);
      // skills records the commit from the URL as the ref of the skill.
      mockRunner.mockImplementation(async () => {
        fs.writeFileSync(
          path.join(root, 'skills-lock.json'),
          JSON.stringify({
            version: 1,
            skills: {
              a: {
                source: 'acme/one',
                ref: commit,
                sourceType: 'github',
                skillPath: 'skills/a/SKILL.md',
                computedHash: 'abc',
              },
              other: {
                source: 'acme/two',
                ref: commit,
                skillPath: 'x/SKILL.md',
              },
            },
          }),
        );
        return 0;
      });

      await skillsSync(ctx([]));

      expect(mockRunner.mock.calls[0][0].slice(0, 2)).toEqual([
        'add',
        `https://github.com/acme/one/tree/${commit}/skills/a`,
      ]);
      const lock = JSON.parse(
        fs.readFileSync(path.join(root, 'skills-lock.json'), 'utf8'),
      );
      expect(lock.skills.a).toMatchObject({ ref: 'main', computedHash: 'abc' });
      // Only the entry of the installed skill is changed.
      expect(lock.skills.other.ref).toBe(commit);

      // The skill is up to date for the next sync, without being fetched.
      mockCheck.mockClear();
      mockRunner.mockClear();
      fs.mkdirSync(path.join(root, '.claude/skills/a'), { recursive: true });
      fs.writeFileSync(path.join(root, '.claude/skills/a/SKILL.md'), '');
      await skillsSync(ctx([]));
      expect(mockCheck).not.toHaveBeenCalled();
      expect(mockRunner).not.toHaveBeenCalled();
      fs.rmSync(root, { recursive: true, force: true });
    })();

    resetCase();
    mockCheck.mockResolvedValue({ name: 'a', folder: 'a', commit });
    // fails when a skills directory or the lock file is a symlink, before anything is fetched
    await (async () => {
      const root = newRoot();
      const outside = newRoot();
      mockGetRepoRoot.mockResolvedValue(root);
      mockRunner.mockResolvedValue(0);
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'] },
      });
      mockResolveSelection.mockResolvedValue(
        selection([decision('a', 'one', 'selected')]),
      );

      fs.symlinkSync(outside, path.join(root, '.claude'));
      await expect(skillsSync(ctx([]))).rejects.toThrow(
        /Refusing to install skills:.*\.claude is a symlink/,
      );
      fs.rmSync(path.join(root, '.claude'));

      fs.mkdirSync(path.join(root, '.claude'));
      fs.symlinkSync(outside, path.join(root, '.claude/skills'));
      await expect(skillsSync(ctx([]))).rejects.toThrow(
        /\.claude\/skills is a symlink/,
      );
      fs.rmSync(path.join(root, '.claude/skills'));

      fs.writeFileSync(path.join(outside, 'lock.json'), '{}');
      fs.symlinkSync(
        path.join(outside, 'lock.json'),
        path.join(root, 'skills-lock.json'),
      );
      await expect(skillsSync(ctx([]))).rejects.toThrow(
        /skills-lock\.json is a symlink/,
      );
      fs.rmSync(path.join(root, 'skills-lock.json'));

      // A skill folder that is a symlink is not installed into.
      fs.mkdirSync(path.join(root, '.claude/skills'));
      fs.symlinkSync(outside, path.join(root, '.claude/skills/a'));
      await expect(skillsSync(ctx([]))).rejects.toThrow(
        'skills sync failed for: airesource:default/a',
      );
      expect(err()).toMatch(
        /skipped airesource:default\/a:.*skills\/a is a symlink/,
      );

      // In a hook, the failure is reported on one line and nothing is installed.
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], hook: true },
      });
      stderrSpy.mockClear();
      fs.rmSync(path.join(root, '.claude/skills/a'));
      fs.rmdirSync(path.join(root, '.claude/skills'));
      fs.symlinkSync(outside, path.join(root, '.claude/skills'));
      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      expect(err()).toMatch(/^Backstage: skills sync skipped: .*is a symlink/);

      expect(mockRunner).not.toHaveBeenCalled();
      expect(fs.readdirSync(outside)).toEqual(['lock.json']);

      // Global installs are not in the project and are not checked.
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], global: true },
      });
      await skillsSync(ctx([]));
      expect(mockRunner).toHaveBeenCalledTimes(1);
      fs.rmSync(root, { recursive: true, force: true });
      fs.rmSync(outside, { recursive: true, force: true });
    })();
  });
});
