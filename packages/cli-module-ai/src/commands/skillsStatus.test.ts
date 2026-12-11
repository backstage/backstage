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

describe('ai skills status', () => {
  let root: string;
  let stdoutSpy: jest.SpiedFunction<typeof process.stdout.write>;

  const beforeEachHook1 = () => {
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
  };
  beforeEach(beforeEachHook1);
  const afterEachHook2 = () => {
    stdoutSpy.mockRestore();
    fs.rmSync(root, { recursive: true, force: true });
  };
  afterEach(afterEachHook2);
  const out = () => stdoutSpy.mock.calls.map(c => c[0]).join('');

  it('reports installed and missing skills from the lock file, and fails with --check only when one is missing', async () => {
    fs.writeFileSync(
      path.join(root, 'skills-lock.json'),
      JSON.stringify({
        version: 1,
        skills: {
          a: {
            source: 'acme/one',
            ref: 'main',
            sourceType: 'github',
            skillPath: 'skills/a/SKILL.md',
          },
        },
      }),
    );
    fs.mkdirSync(path.join(root, '.claude', 'skills', 'a'), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(root, '.claude', 'skills', 'a', 'SKILL.md'),
      '---\nname: a\n---\n',
    );
    (cli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code'] },
    });

    await skillsStatus(ctx);
    expect(out()).toContain('component:default/svc');
    // control characters from the catalog are escaped before they are printed
    mockResolveSelection.mockResolvedValueOnce({
      context: { componentRef: 'component:default/s\u001b[2Jvc' },
      agents: ['claude-code'],
      decisions: [],
    });
    await skillsStatus(ctx);
    expect(out()).not.toContain('\u001b');
    expect(out()).toMatch(/✔ a\s+installed/);
    expect(out()).toMatch(/✖ b\s+missing/);
    expect(out()).toContain('1 installed, 1 missing');

    // Without --check, the command only reports.
    (cli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code'], check: true },
    });
    await expect(skillsStatus(ctx)).rejects.toThrow(
      '1 skill(s) are not installed',
    );
    expect(out()).toMatch(/✖ b\s+missing/);

    // The skill is missing for one of the agents, which counts as missing.
    (cli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code', 'codex'], check: true },
    });
    await expect(skillsStatus(ctx)).rejects.toThrow(
      '2 skill(s) are not installed',
    );

    fs.mkdirSync(path.join(root, '.claude', 'skills', 'b'), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(root, '.claude', 'skills', 'b', 'SKILL.md'),
      '---\nname: b\n---\n',
    );
    fs.writeFileSync(
      path.join(root, 'skills-lock.json'),
      JSON.stringify({
        version: 1,
        skills: Object.fromEntries(
          ['a', 'b'].map(name => [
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
    (cli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code'], check: true },
    });
    await expect(skillsStatus(ctx)).resolves.toBeUndefined();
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
    fs.writeFileSync(
      path.join(root, 'skills-lock.json'),
      JSON.stringify({
        version: 1,
        skills: {
          shared: {
            source: 'acme/one',
            ref: 'main',
            sourceType: 'github',
            skillPath: 'skills/shared/SKILL.md',
          },
        },
      }),
    );
    fs.mkdirSync(path.join(root, '.claude', 'skills', 'shared'), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(root, '.claude', 'skills', 'shared', 'SKILL.md'),
      '---\nname: shared\n---\n',
    );
    (cli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code', 'codex'] },
    });

    await skillsStatus(ctx);
    expect(out()).toMatch(/✔ a\s+installed/);
    expect(out()).toMatch(/✖ b\s+missing/);
    expect(out()).toContain('1 installed, 1 missing');
  });
});
