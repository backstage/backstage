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
const mockCompare = jest.fn();
const mockWithSyncLock = jest.fn();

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
jest.mock('../lib/skillContent', () => ({
  compareInstalledCopies: (...args: unknown[]) => mockCompare(...args),
}));
jest.mock('../lib/syncLock', () => ({
  withSyncLock: (...args: unknown[]) => mockWithSyncLock(...args),
}));
jest.mock('../lib/runSkills', () => ({
  ...jest.requireActual('../lib/runSkills'),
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

  beforeEach(() => {
    jest.clearAllMocks();
    // By default no agent has a copy of any skill.
    mockCompare.mockImplementation(
      async (invocation: { ref: string; agents: string[] }) => ({
        name: invocation.ref.split('/').pop(),
        folder: invocation.ref.split('/').pop(),
        states: Object.fromEntries(invocation.agents.map(a => [a, 'missing'])),
      }),
    );
    mockWithSyncLock.mockImplementation(
      async (_dir: string, fn: (signal: AbortSignal) => Promise<unknown>) =>
        fn(new AbortController().signal),
    );
    stdoutSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    stderrSpy = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);
  });
  afterEach(() => {
    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
  });
  const out = () => stdoutSpy.mock.calls.map(c => c[0]).join('');
  const err = () => stderrSpy.mock.calls.map(c => c[0]).join('');

  it('runs one skills add per skill, even within one repository, with explicit agents and reports skipped skills', async () => {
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
    expect(
      mockCompare.mock.calls.map(([inv, root]) => [inv.ref, root]),
    ).toEqual([
      ['airesource:default/a', undefined],
      ['airesource:default/b', undefined],
    ]);
    expect(mockWithSyncLock).not.toHaveBeenCalled();
    expect(err()).toMatch(
      /Skipped airesource:default\/c.*outside the component scope/,
    );
  });

  it('prints commands without running them for --dry-run', async () => {
    (mockCli as jest.Mock).mockReturnValue({
      flags: { agent: ['codex'], 'dry-run': true },
    });
    mockResolveSelection.mockResolvedValue(
      selection([decision('a', 'one', 'selected')]),
    );
    await skillsSync(ctx([]));
    expect(mockRunner).not.toHaveBeenCalled();
    expect(out()).toContain(
      `skills add ${url('one', 'a')} -a codex -y --copy --json`,
    );
  });

  it('passes --allow-file-sources to the selection and prints local paths in a dry run', async () => {
    (mockCli as jest.Mock).mockReturnValue({
      flags: { agent: ['codex'], 'dry-run': true, 'allow-file-sources': true },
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
    expect(out()).toContain('skills add /skills/a -a codex -y --copy --json');
  });

  it('does nothing and succeeds when no skill is installable', async () => {
    (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
    mockResolveSelection.mockResolvedValue(
      selection([decision('c', 'two', 'skipped')]),
    );
    await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
    expect(mockRunner).not.toHaveBeenCalled();
    expect(out()).toMatch(/No applicable skills/);
    expect(err()).toMatch(/Skipped airesource:default\/c/);
  });

  it('continues after a failing skill and fails at the end naming it', async () => {
    (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
    mockResolveSelection.mockResolvedValue(
      selection([
        decision('a', 'one', 'selected'),
        decision('b', 'two', 'selected'),
      ]),
    );
    mockRunner.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    await expect(skillsSync(ctx([]))).rejects.toThrow(/airesource:default\/a/);
    expect(mockRunner).toHaveBeenCalledTimes(2);
  });

  it('installs only into the agents whose copy is missing or differs, and skips skills that are up to date', async () => {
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
      for (const dir of ['.claude/skills', '.agents/skills']) {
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
    mockCompare.mockImplementation(async (invocation: { source: string }) =>
      invocation.source === url('one', 'a')
        ? {
            name: 'A',
            folder: 'a',
            states: { 'claude-code': 'ok', codex: 'differs' },
          }
        : {
            name: 'b',
            folder: 'b',
            states: { 'claude-code': 'ok', codex: 'ok' },
          },
    );

    await skillsSync(ctx([]));

    expect(mockCompare).toHaveBeenCalledWith(
      expect.objectContaining({ source: url('one', 'a') }),
      root,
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
    // The comparison and the installation run while the project is locked.
    expect(mockWithSyncLock).toHaveBeenCalledWith(
      root,
      expect.any(Function),
      expect.objectContaining({ waitMs: 600_000 }),
    );
    expect(out()).toContain('Installed 1 skill(s)');

    mockRunner.mockClear();
    mockCompare.mockImplementation(async (invocation: { ref: string }) => ({
      name: invocation.ref.split('/').pop(),
      folder: invocation.ref.split('/').pop(),
      states: { 'claude-code': 'ok', codex: 'ok' },
    }));
    await skillsSync(ctx([]));
    expect(mockRunner).not.toHaveBeenCalled();
    expect(out()).toContain('All 2 skill(s) are up to date.');
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('installs nothing when two skills have the same name', async () => {
    // Both skills are named "shared" in their SKILL.md.
    mockCompare.mockImplementation(
      async (invocation: { agents: string[] }) => ({
        name: 'shared',
        folder: 'shared',
        states: Object.fromEntries(invocation.agents.map(a => [a, 'missing'])),
      }),
    );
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
  });

  it('installs a skill again when the lock file does not record it from its source', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-lock-entry-'));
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
      mockCompare.mockResolvedValue({
        name: 'a',
        folder: 'a',
        states: { 'claude-code': 'ok' },
      });
      mockRunner.mockResolvedValue(0);

      // The copy matches, but the lock records the skill at another ref.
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
  });

  it('fails without installing when a skill cannot be fetched for the comparison', async () => {
    (mockCli as jest.Mock).mockReturnValue({ flags: { agent: ['codex'] } });
    mockResolveSelection.mockResolvedValue(
      selection([decision('a', 'one', 'selected')]),
    );
    mockCompare.mockRejectedValue(new Error('Could not fetch the repository'));

    await expect(skillsSync(ctx([]))).rejects.toThrow(
      'Could not fetch the repository',
    );
    expect(mockRunner).not.toHaveBeenCalled();
  });

  it('runs project installs from the repository root and falls back to the current directory outside a repository', async () => {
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
      expect.any(AbortSignal),
    );

    mockGetRepoRoot.mockResolvedValueOnce(undefined);
    await skillsSync(ctx([]));
    expect(mockRunner).toHaveBeenLastCalledWith(
      expect.any(Array),
      {},
      undefined,
      expect.any(AbortSignal),
    );
  });

  it('fails before running skills on an unsupported Node.js version, but still allows --dry-run', async () => {
    mockResolveSelection.mockResolvedValue(
      selection([decision('a', 'one', 'selected')]),
    );
    const original = Object.getOwnPropertyDescriptor(process.versions, 'node')!;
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

    beforeEach(() => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sync-hook-'));
      mockGetRepoRoot.mockResolvedValue(repoRoot);
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], hook: true },
      });
    });
    afterEach(() => {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    });

    it('installs only skills missing from the lock file, quietly, and prints a single summary line', async () => {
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
          expect.any(AbortSignal),
        ],
      ]);
      expect(out()).toBe(
        'Backstage: installed 1 skill(s) (b), 1 up to date.\n',
      );
      expect(err()).toBe('');
      // Only the skill that is installed is fetched and checked, while the
      // project is locked.
      expect(
        mockCompare.mock.calls.map(([inv, root]) => [inv.ref, root]),
      ).toEqual([['airesource:default/b', undefined]]);
      expect(mockWithSyncLock).toHaveBeenCalledWith(
        repoRoot,
        expect.any(Function),
        { waitMs: 60_000 },
      );
    });

    it('checks new skills before installing them, also against installed ones', async () => {
      installDir('a');
      fs.writeFileSync(
        path.join(repoRoot, 'skills-lock.json'),
        JSON.stringify({ version: 1, skills: { a: lockEntry('a', 'one') } }),
      );
      // b has the name "a" in its SKILL.md, so it would replace the installed a.
      mockCompare.mockResolvedValue({ name: 'A', folder: 'a', states: {} });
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
      mockCompare.mockImplementation(async (invocation: { ref: string }) => {
        if (invocation.ref.endsWith('/b')) {
          throw new Error('SKILL.md has no description in its front matter');
        }
        return { name: 'c', folder: 'c', states: {} };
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
      expect(out()).toBe(
        'Backstage: installed 1 skill(s) (c), 1 up to date.\n',
      );

      // Waiting too long for another sync skips the hook with a warning.
      stderrSpy.mockClear();
      mockRunner.mockClear();
      mockWithSyncLock.mockRejectedValue(
        new Error('Another skills sync is running'),
      );
      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();
      expect(mockRunner).not.toHaveBeenCalled();
      expect(err()).toContain('Another skills sync is running');
    });

    it('only prints the pending commands with --dry-run', async () => {
      (mockCli as jest.Mock).mockReturnValue({
        flags: { agent: ['claude-code'], hook: true, 'dry-run': true },
      });
      mockResolveSelection.mockResolvedValue(
        selection([decision('b', 'one', 'selected')]),
      );

      await expect(skillsSync(ctx([]))).resolves.toBeUndefined();

      expect(mockRunner).not.toHaveBeenCalled();
      expect(out()).toContain(url('one', 'b'));
      expect(err()).toBe('');
    });

    it('skips an already installed local source', async () => {
      const skillDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-local-src-'));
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
    });

    it('prints nothing when every skill is already installed, but reinstalls skills whose folder is missing', async () => {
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
      expect(out()).toBe(
        'Backstage: installed 1 skill(s) (a), 0 up to date.\n',
      );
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
});
