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
import type { CliCommandContext } from '@backstage/cli-node';

const mockResolveSelection = jest.fn();
const mockGetRepoRoot = jest.fn();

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

import skillsStatus from './skillsStatus';
import { cli } from 'cleye';

const ctx = {
  args: [],
  info: { name: 'ai skills status', usage: 'backstage-cli ai skills status' },
} as unknown as CliCommandContext;

const decision = (name: string) => ({
  ref: `airesource:default/${name}`,
  name,
  status: 'selected',
  via: 'scope',
  reason: 'owned by group:default/a',
  source: {
    repoUrl: 'https://github.com/acme/one',
    ref: 'main',
    installUrl: `https://github.com/acme/one/tree/main/skills/${name}`,
  },
});

const writeLock = (root: string, names: string[]) =>
  fs.writeFileSync(
    path.join(root, 'skills-lock.json'),
    JSON.stringify({
      version: 1,
      skills: Object.fromEntries(
        names.map(name => [
          name,
          {
            source: 'acme/one',
            ref: 'main',
            sourceType: 'github',
            skillPath: `skills/${name}/SKILL.md`,
          },
        ]),
      ),
    }),
  );

const installSkill = (root: string, agentDir: string, name: string) => {
  const dir = path.join(root, agentDir, 'skills', name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: a\n---\n');
};

describe('ai skills status', () => {
  let root: string;
  let stdoutSpy: jest.SpiedFunction<typeof process.stdout.write>;
  let stderrSpy: jest.SpiedFunction<typeof process.stderr.write>;

  beforeEach(() => {
    jest.clearAllMocks();
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-status-'));
    mockGetRepoRoot.mockResolvedValue(root);
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/svc' },
      agents: ['claude-code'],
      decisions: [decision('a'), decision('b')],
    });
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
    fs.rmSync(root, { recursive: true, force: true });
  });

  const out = () => stdoutSpy.mock.calls.map(c => c[0]).join('');
  const err = () => stderrSpy.mock.calls.map(c => c[0]).join('');
  const setFlags = (flags: Record<string, unknown>) =>
    (cli as jest.Mock).mockReturnValue({ flags });
  const run = () => {
    stdoutSpy.mockClear();
    stderrSpy.mockClear();
    return skillsStatus(ctx);
  };

  it('reports installed and missing skills with their missing agents, and fails with --check naming the missing skills', async () => {
    writeLock(root, ['a']);
    installSkill(root, '.claude', 'a');
    // Without --check, the command only reports, so it resolves even when a
    // skill is missing.
    setFlags({ agent: ['claude-code'] });

    await run();
    expect(out()).toContain('component:default/svc');
    expect(out()).toContain('(claude-code)');
    expect(out()).toMatch(/✔ a\s+installed/);
    expect(out()).toMatch(/✖ b\s+missing \(claude-code\)/);
    expect(out()).toContain('1 installed, 1 missing');

    // control characters from the catalog are escaped before they are printed
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/s\u001b[2Jvc' },
      agents: ['claude-code'],
      decisions: [decision('a')],
    });
    await run();
    expect(out()).toContain('component:default/s\\x1b[2Jvc');
    expect(out()).not.toContain('\u001b');
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/svc' },
      agents: ['claude-code'],
      decisions: [decision('a'), decision('b')],
    });

    // The skill is missing for one of the agents, which counts as missing.
    setFlags({ agent: ['claude-code'], check: true });
    await expect(run()).rejects.toThrow(
      '1 skill(s) are not installed: b (claude-code)',
    );

    setFlags({ agent: ['claude-code', 'codex'], check: true });
    await expect(run()).rejects.toThrow(
      '2 skill(s) are not installed: a (codex), b (claude-code, codex)',
    );
    expect(out()).toMatch(/✖ a\s+missing \(codex\)/);
    expect(out()).toMatch(/✖ b\s+missing \(claude-code, codex\)/);

    writeLock(root, ['a', 'b']);
    installSkill(root, '.claude', 'b');
    setFlags({ agent: ['claude-code'], check: true });
    await expect(run()).resolves.toBeUndefined();
    expect(out()).toContain('2 installed, 0 missing');
  });

  it('checks each skill against its own target agents, even when skills share a source', async () => {
    const shared = {
      repoUrl: 'https://github.com/acme/one',
      ref: 'main',
      installUrl: 'https://github.com/acme/one/tree/main/skills/shared',
    };
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/svc' },
      agents: ['claude-code', 'codex'],
      decisions: [
        { ...decision('a'), source: shared, agents: ['claude-code'] },
        { ...decision('b'), source: shared, agents: ['codex'] },
      ],
    });
    writeLock(root, ['shared']);
    installSkill(root, '.claude', 'shared');
    setFlags({ agent: ['claude-code', 'codex'] });

    await run();
    expect(out()).toMatch(/✔ a\s+installed/);
    expect(out()).toMatch(/✖ b\s+missing \(codex\)/);
    expect(out()).toContain('1 installed, 1 missing');
  });

  it('renders one row for a skill that is selected behind two decisions with the same source and agents', async () => {
    const shared = {
      repoUrl: 'https://github.com/acme/one',
      ref: 'main',
      installUrl: 'https://github.com/acme/one/tree/main/skills/shared',
    };
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/svc' },
      agents: ['claude-code'],
      decisions: [
        { ...decision('a'), source: shared },
        { ...decision('a-again'), source: shared },
      ],
    });
    setFlags({ agent: ['claude-code'], check: true });

    await expect(run()).rejects.toThrow(
      '1 skill(s) are not installed: a (claude-code)',
    );
    expect(out()).toMatch(/✖ a\s+missing/);
    expect(out()).not.toContain('a-again');
    expect(out()).toContain('0 installed, 1 missing');
  });

  it('prints one message and passes --check when no skill applies, and reports skipped skills on standard error', async () => {
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/svc' },
      agents: ['claude-code'],
      decisions: [
        {
          ref: 'airesource:default/local',
          name: 'local',
          status: 'skipped',
          via: 'scope',
          reason: 'file sources are disabled; pass --allow-file-sources',
        },
      ],
    });
    setFlags({ agent: ['claude-code'], check: true });

    await expect(run()).resolves.toBeUndefined();
    expect(out()).toBe('No applicable skills.\n');
    expect(err()).toContain(
      'Skipped airesource:default/local: file sources are disabled; pass --allow-file-sources',
    );
  });

  it('reports every skill as missing when skills-lock.json is missing or corrupt', async () => {
    setFlags({ agent: ['claude-code'], check: true });

    await expect(run()).rejects.toThrow(
      '2 skill(s) are not installed: a (claude-code), b (claude-code)',
    );
    expect(out()).toMatch(/✖ a\s+missing \(claude-code\)/);
    expect(out()).toMatch(/✖ b\s+missing \(claude-code\)/);

    fs.writeFileSync(path.join(root, 'skills-lock.json'), '{oops');
    await expect(run()).rejects.toThrow(
      '2 skill(s) are not installed: a (claude-code), b (claude-code)',
    );
  });

  it('matches local file: sources against the lock file when --allow-file-sources is passed', async () => {
    const localDir = path.join(root, 'local-skill');
    fs.mkdirSync(localDir);
    fs.writeFileSync(
      path.join(localDir, 'SKILL.md'),
      '---\nname: local-skill\n---\n',
    );
    // The real path is what the resolver passes on, and what `skills add`
    // receives.
    const dir = fs.realpathSync(localDir);
    mockResolveSelection.mockResolvedValue({
      context: { componentRef: 'component:default/svc' },
      agents: ['claude-code'],
      decisions: [
        {
          ...decision('local-skill'),
          source: { repoUrl: dir, ref: '', installUrl: dir },
        },
      ],
    });
    fs.writeFileSync(
      path.join(root, 'skills-lock.json'),
      JSON.stringify({
        version: 1,
        skills: {
          'local-skill': { source: 'local-skill', sourceType: 'local' },
        },
      }),
    );
    installSkill(root, '.claude', 'local-skill');
    setFlags({
      agent: ['claude-code'],
      'allow-file-sources': true,
      check: true,
    });

    await expect(run()).resolves.toBeUndefined();
    expect(mockResolveSelection).toHaveBeenCalledWith(
      expect.objectContaining({ allowFileSources: true }),
    );
    expect(out()).toMatch(/✔ local-skill\s+installed/);
    expect(out()).toContain('1 installed, 0 missing');
  });

  it('rejects an unknown agent id', async () => {
    setFlags({ agent: ['claudecode'] });

    await expect(run()).rejects.toThrow('Unknown agent "claudecode"');
    expect(mockResolveSelection).not.toHaveBeenCalled();
  });
});
