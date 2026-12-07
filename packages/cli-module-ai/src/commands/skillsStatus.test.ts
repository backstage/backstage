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
const mockCompare = jest.fn();

jest.mock('cleye', () => ({
  cli: jest.fn().mockReturnValue({ flags: {} }),
}));
jest.mock('../lib/resolveContext', () => ({
  resolveSelection: (...args: unknown[]) => mockResolveSelection(...args),
}));
jest.mock('../lib/skillContent', () => ({
  compareInstalledCopies: (...args: unknown[]) => mockCompare(...args),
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

  beforeEach(() => {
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
  });
  afterEach(() => {
    stdoutSpy.mockRestore();
    fs.rmSync(root, { recursive: true, force: true });
  });
  const out = () => stdoutSpy.mock.calls.map(c => c[0]).join('');

  it('reports installed and missing skills, and fails with --check only when one is missing', async () => {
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
    expect(out()).toMatch(/✔ a\s+installed/);
    expect(out()).toMatch(/✖ b\s+missing/);
    expect(out()).toContain('1 installed, 1 missing');

    // Without --check, nothing is fetched.
    expect(mockCompare).not.toHaveBeenCalled();
  });

  it('compares the installed copies with their sources for --check, and fails when one is missing or out of date', async () => {
    mockResolveSelection.mockResolvedValue({
      context: {},
      agents: ['claude-code', 'codex'],
      decisions: [decision('a'), decision('b'), decision('c')],
    });
    (cli as jest.Mock).mockReturnValue({
      flags: { agent: ['claude-code', 'codex'], check: true },
    });
    mockCompare.mockImplementation(async (invocation: { ref: string }) => {
      if (invocation.ref.endsWith('/a')) {
        return { folder: 'a', states: { 'claude-code': 'ok', codex: 'ok' } };
      }
      if (invocation.ref.endsWith('/b')) {
        return {
          folder: 'b',
          states: { 'claude-code': 'ok', codex: 'differs' },
        };
      }
      return {
        folder: 'c',
        states: { 'claude-code': 'missing', codex: 'missing' },
      };
    });

    await expect(skillsStatus(ctx)).rejects.toThrow(
      '2 skill(s) are not installed or not up to date',
    );
    expect(mockCompare).toHaveBeenCalledWith(
      expect.objectContaining({ ref: 'airesource:default/a' }),
      root,
    );
    expect(out()).toMatch(/✔ a\s+installed/);
    expect(out()).toMatch(/✖ b\s+out of date for codex/);
    expect(out()).toMatch(/✖ c\s+missing/);

    mockCompare.mockRejectedValue(new Error('Could not fetch the repository'));
    await expect(skillsStatus(ctx)).rejects.toThrow(
      'Could not fetch the repository',
    );

    mockCompare.mockResolvedValue({
      folder: 'a',
      states: { 'claude-code': 'ok', codex: 'ok' },
    });
    await expect(skillsStatus(ctx)).resolves.toBeUndefined();
  });
});
