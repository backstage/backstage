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
import type { SkillDecision } from './selectSkills';
import {
  assertDistinctInstallFolders,
  buildSkillsArgs,
  pinInstallUrl,
  planSkillsInvocations,
} from './skillsPlan';
import {
  assertSkillsNodeVersion,
  createSkillsRunner,
  resolveSkillsBin,
  runSkills,
} from './skillsRunner';
import { formatSkillsCommand, formatSkillsJson } from './skillsFormat';

const selected = (
  name: string,
  installUrl: string,
  ghHost?: string,
): SkillDecision => ({
  ref: `airesource:default/${name}`,
  name,
  status: 'selected',
  via: 'scope',
  reason: 'owned by group:default/a',
  source: {
    repoUrl: 'https://example.com/acme/skills',
    ref: 'main',
    installUrl,
    ...(ghHost ? { ghHost } : {}),
  },
});
const skipped: SkillDecision = {
  ref: 'airesource:default/nope',
  name: 'nope',
  status: 'skipped',
  via: 'scope',
  reason: 'outside the component scope',
};

const one = 'https://github.com/acme/skills/tree/main/skills/one';
const two = 'https://github.com/acme/skills/tree/main/skills/two';
const ghe = 'https://github.acme.com/o/r/tree/v1/skills/three';

describe('planSkillsInvocations', () => {
  it('plans one invocation per distinct skill source, without --skill, and ignores skipped skills; installs a skill only into the target agents it supports, merging agents for a shared source; formats a copy-pasteable command with the same environment policy as the runner', async () => {
    // plans one invocation per distinct skill source, without --skill, and ignores skipped skills
    await (async () => {
      const plan = planSkillsInvocations(
        [
          selected('two', two),
          selected('one', one),
          // Same source reached through a second entity: installed once.
          selected('one-again', one),
          selected('three', ghe, 'github.acme.com'),
          skipped,
        ],
        { agents: ['claude-code', 'cursor'], global: false },
      );
      expect(plan.map(i => i.ref)).toEqual([
        'airesource:default/three',
        'airesource:default/one',
        'airesource:default/two',
      ]);
      expect(plan.map(buildSkillsArgs)).toEqual([
        [
          'add',
          ghe,
          '-a',
          'claude-code',
          '-a',
          'cursor',
          '-y',
          '--copy',
          '--json',
        ],
        [
          'add',
          one,
          '-a',
          'claude-code',
          '-a',
          'cursor',
          '-y',
          '--copy',
          '--json',
        ],
        [
          'add',
          two,
          '-a',
          'claude-code',
          '-a',
          'cursor',
          '-y',
          '--copy',
          '--json',
        ],
      ]);
      expect(plan.map(i => i.env)).toEqual([
        { GH_HOST: 'github.acme.com' },
        {},
        {},
      ]);
      // A github.com source is not read from an inherited Enterprise host.
      const inherited = process.env.GH_HOST;
      process.env.GH_HOST = 'ghe.example.com';
      try {
        expect(
          planSkillsInvocations(
            [selected('one', one), selected('t', ghe, 'github.acme.com')],
            {
              agents: ['claude-code'],
              global: false,
            },
          ).map(i => i.env),
        ).toEqual([{ GH_HOST: 'github.acme.com' }, { GH_HOST: 'github.com' }]);
      } finally {
        if (inherited === undefined) {
          delete process.env.GH_HOST;
        } else {
          process.env.GH_HOST = inherited;
        }
      }

      const global = planSkillsInvocations([selected('one', one)], {
        agents: ['codex'],
        global: true,
      });
      expect(global.map(buildSkillsArgs)).toEqual([
        ['add', one, '-a', 'codex', '-y', '--copy', '--json', '-g'],
      ]);
      expect(
        planSkillsInvocations([skipped], { agents: ['codex'], global: false }),
      ).toEqual([]);
    })();

    // installs a skill only into the target agents it supports, merging agents for a shared source
    await (async () => {
      const only = (decision: SkillDecision, agents: string[]) => ({
        ...decision,
        agents,
      });
      const plan = planSkillsInvocations(
        [
          only(selected('one', one), ['claude-code']),
          // Shares its source with `one`, so the agents are merged.
          only(selected('one-again', one), ['cursor']),
          only(selected('two', two), ['claude-code']),
        ],
        { agents: ['claude-code', 'cursor', 'codex'], global: false },
      );
      expect(plan.map(buildSkillsArgs)).toEqual([
        [
          'add',
          one,
          '-a',
          'claude-code',
          '-a',
          'cursor',
          '-y',
          '--copy',
          '--json',
        ],
        ['add', two, '-a', 'claude-code', '-y', '--copy', '--json'],
      ]);
    })();

    // plans every decision on its own without merging, one row per skill and
    // its own agents, in ref order
    await (async () => {
      const only = (decision: SkillDecision, agents: string[]) => ({
        ...decision,
        agents,
      });
      const plan = planSkillsInvocations(
        [
          only(selected('two', two), ['codex']),
          only(selected('one', one), ['claude-code']),
          // The same skill behind a second decision, planned once.
          only(selected('one', one), ['claude-code']),
          // Shares its source with `one`, but keeps its own agents.
          only(selected('one-again', one), ['cursor']),
          skipped,
        ],
        {
          agents: ['claude-code', 'cursor', 'codex'],
          global: false,
          mergeBySource: false,
        },
      );
      expect(plan.map(i => [i.ref, i.agents])).toEqual([
        ['airesource:default/one', ['claude-code']],
        ['airesource:default/one-again', ['cursor']],
        ['airesource:default/two', ['codex']],
      ]);
    })();

    // formats a copy-pasteable command with the same environment policy as the runner
    await (async () => {
      const originalEnv = { ...process.env };
      try {
        delete process.env.DISABLE_TELEMETRY;
        delete process.env.GH_HOST;
        delete process.env.GH_TOKEN;
        delete process.env.GH_ENTERPRISE_TOKEN;
        delete process.env.GITHUB_TOKEN;
        delete process.env.GITHUB_ENTERPRISE_TOKEN;
        const [plain] = planSkillsInvocations(
          [selected('one', 'https://github.com/a/b/tree/main/my skill')],
          { agents: ['codex'], global: false },
        );
        expect(formatSkillsCommand(plain)).toBe(
          "DISABLE_TELEMETRY=1 skills add 'https://github.com/a/b/tree/main/my skill' -a codex -y --copy --json",
        );
        // control characters from the catalog are printed as visible escapes
        const [controls] = planSkillsInvocations(
          [selected('one', 'https://github.com/a/b/tree/main/x\u001b[2Jy')],
          { agents: ['codex'], global: false },
        );
        expect(formatSkillsCommand(controls)).toContain('x\\x1b[2Jy');
        expect(formatSkillsCommand(controls)).not.toContain('\u001b');
        const [enterprise] = planSkillsInvocations(
          [selected('three', ghe, 'github.acme.com')],
          { agents: ['codex'], global: true },
        );
        expect(formatSkillsCommand(enterprise)).toBe(
          `DISABLE_TELEMETRY=1 GH_HOST=github.acme.com skills add ${ghe} -a codex -y --copy --json -g`,
        );

        // Inherited tokens are unset for a host that the user did not set, and
        // only their names are printed.
        process.env.GH_TOKEN = 'secret-token';
        process.env.GH_ENTERPRISE_TOKEN = 'secret-ghe-token';
        process.env.DISABLE_TELEMETRY = '0';
        const command = formatSkillsCommand(enterprise);
        expect(command).toBe(
          `env -u GH_TOKEN -u GH_ENTERPRISE_TOKEN GH_HOST=github.acme.com skills add ${ghe} -a codex -y --copy --json -g`,
        );
        expect(command).not.toContain('secret');

        process.env.GH_HOST = 'GITHUB.acme.com';
        expect(formatSkillsCommand(enterprise)).toBe(
          `GH_HOST=github.acme.com skills add ${ghe} -a codex -y --copy --json -g`,
        );
      } finally {
        process.env = originalEnv;
      }
    })();
  });
});

describe('checked skills', () => {
  it('selects the checked skill by name, so that skills add installs nothing else; finds skills with the same name, whatever agents they target', async () => {
    // selects the checked skill by name, so that skills add installs nothing else
    await (async () => {
      const [invocation] = planSkillsInvocations([selected('one', one)], {
        agents: ['codex'],
        global: false,
      });
      expect(buildSkillsArgs({ ...invocation, skill: 'My Skill' })).toEqual([
        'add',
        one,
        '-a',
        'codex',
        '--skill',
        'My Skill',
        '-y',
        '--copy',
        '--json',
      ]);
    })();

    // installs from the checked commit instead of the ref
    await (async () => {
      const commit = '0123456789abcdef0123456789abcdef01234567';
      const [invocation] = planSkillsInvocations([selected('one', one)], {
        agents: ['codex'],
        global: false,
      });
      expect(buildSkillsArgs({ ...invocation, commit })[1]).toBe(
        `https://github.com/acme/skills/tree/${commit}/skills/one`,
      );
      expect(
        pinInstallUrl(
          'https://gitlab.example.com:8443/group/sub/repo/-/tree/main/a/b',
          commit,
        ),
      ).toBe(
        `https://gitlab.example.com:8443/group/sub/repo/-/tree/${commit}/a/b`,
      );
      expect(
        pinInstallUrl(
          'https://ghe.example.com/acme/skills/tree/v1/skills/a',
          commit,
          'ghe.example.com',
        ),
      ).toBe(`https://ghe.example.com/acme/skills/tree/${commit}/skills/a`);
      expect(() =>
        pinInstallUrl('https://github.com/acme/skills', commit),
      ).toThrow('is not a skill tree URL');
    })();

    // finds skills with the same name, whatever agents they target
    await (async () => {
      const inv = (name: string, agents: string[], global = false) => ({
        ref: `airesource:default/${name}`,
        source: `https://github.com/acme/skills/tree/main/skills/${name}`,
        agents,
        global,
        env: {},
      });
      // skills records skills by name in its lock files, so separate skills
      // directories, in a project or globally, do not keep them apart.
      for (const global of [false, true]) {
        expect(() =>
          assertDistinctInstallFolders([
            { invocation: inv('a', ['claude-code'], global), folder: 'same' },
            { invocation: inv('b', ['codex'], global), folder: 'same' },
          ]),
        ).toThrow(
          'airesource:default/a and airesource:default/b are both installed as "same"',
        );
      }
      const shared = inv('a', ['codex']);
      expect(() =>
        assertDistinctInstallFolders([
          { invocation: shared, folder: 'same' },
          { invocation: shared, folder: 'same' },
          { invocation: inv('b', ['codex']), folder: 'other' },
        ]),
      ).not.toThrow();
    })();
  });
});

describe('runSkills', () => {
  const inv = (name: string, env: Record<string, string> = {}) => ({
    ref: `airesource:default/${name}`,
    source: `https://github.com/acme/skills/tree/main/skills/${name}`,
    agents: ['codex'],
    global: false,
    env,
  });

  it('stops at once when the signal is aborted; continues after failures and reports which skills failed', async () => {
    // stops at once when the signal is aborted
    await (async () => {
      const controller = new AbortController();
      const run = jest.fn(async () => {
        controller.abort(new Error('lost the lock'));
        throw new Error('killed');
      });
      const log = jest.fn();
      await expect(
        runSkills(
          [inv('a'), inv('b')],
          run,
          log,
          undefined,
          undefined,
          controller.signal,
        ),
      ).rejects.toThrow('lost the lock');
      expect(run).toHaveBeenCalledTimes(1);
      expect(run.mock.calls[0]).toContain(controller.signal);
      expect(log).not.toHaveBeenCalled();
    })();

    // continues after failures and reports which skills failed
    await (async () => {
      const run = jest
        .fn()
        .mockResolvedValueOnce(1)
        .mockRejectedValueOnce(new Error('spawn failed'))
        .mockResolvedValueOnce(0);
      const log = jest.fn();
      const result = await runSkills(
        [inv('a', { GH_HOST: 'h.example.com' }), inv('b'), inv('c')],
        run,
        log,
        '/work/repo',
      );
      expect(run).toHaveBeenCalledTimes(3);
      expect(run).toHaveBeenNthCalledWith(
        1,
        [
          'add',
          'https://github.com/acme/skills/tree/main/skills/a',
          '-a',
          'codex',
          '-y',
          '--copy',
          '--json',
        ],
        { GH_HOST: 'h.example.com' },
        '/work/repo',
        undefined,
      );
      expect(result.failed).toEqual([
        'airesource:default/a',
        'airesource:default/b',
      ]);
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining('airesource:default/a'),
      );
      expect(log).toHaveBeenCalledWith(expect.stringContaining('spawn failed'));
    })();
  });
});

describe('createSkillsRunner', () => {
  const originalEnv = { ...process.env };
  let dir: string;
  let bin: string;
  let out: string;

  const setUp = () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-module-ai-'));
    out = path.join(dir, 'out.json');
    bin = path.join(dir, 'fake-skills.js');
    fs.writeFileSync(
      bin,
      `require('fs').writeFileSync(process.env.TEST_OUT, JSON.stringify({
        args: process.argv.slice(2),
        cwd: process.cwd(),
        telemetry: process.env.DISABLE_TELEMETRY,
        ghHost: process.env.GH_HOST,
        discarded: [1, 2].map(fd => {
          const fs = require('fs');
          try {
            return fs.fstatSync(fd).rdev === fs.statSync(require('os').devNull).rdev;
          } catch {
            return true;
          }
        }),
        tokens: [process.env.GH_TOKEN, process.env.GH_ENTERPRISE_TOKEN],
      }));
      process.exit(Number(process.env.TEST_EXIT || 0));`,
    );
    process.env.TEST_OUT = out;
  };
  beforeEach(setUp);
  const tearDown = () => {
    fs.rmSync(dir, { recursive: true, force: true });
    process.env = { ...originalEnv };
  };
  afterEach(tearDown);
  const resetCase = () => {
    tearDown();
    setUp();
  };
  const read = () => JSON.parse(fs.readFileSync(out, 'utf8'));

  it('disables skills telemetry unless the user set it, merges the invocation env, and runs in the given directory; discards both output streams in quiet mode; keeps GitHub tokens away from a GH_HOST that the user did not set; propagates the exit code and rejects when the process cannot be spawned', async () => {
    // disables skills telemetry unless the user set it, merges the invocation env, and runs in the given directory
    await (async () => {
      delete process.env.DISABLE_TELEMETRY;
      const run = createSkillsRunner(bin);
      await expect(
        run(['add', 'x'], { GH_HOST: 'h.example.com' }, dir),
      ).resolves.toBe(0);
      expect(read()).toEqual({
        args: ['add', 'x'],
        cwd: fs.realpathSync(dir),
        telemetry: '1',
        ghHost: 'h.example.com',
        discarded: [false, expect.any(Boolean)],
        tokens: [null, null],
      });

      process.env.DISABLE_TELEMETRY = '0';
      await run(['add', 'y'], {});
      expect(read().telemetry).toBe('0');
      expect(read().cwd).toBe(fs.realpathSync(process.cwd()));
    })();

    resetCase();
    // discards both output streams in quiet mode
    await (async () => {
      await createSkillsRunner(bin, { quiet: true })(['add', 'x'], {});
      expect(read().discarded).toEqual([true, true]);
    })();

    resetCase();
    // keeps GitHub tokens away from a GH_HOST that the user did not set
    await (async () => {
      process.env.GH_TOKEN = 'gh-token';
      process.env.GH_ENTERPRISE_TOKEN = 'ghe-token';
      delete process.env.GH_HOST;
      const run = createSkillsRunner(bin);

      await run(['add', 'x'], { GH_HOST: 'evil.example.com' });
      expect(read().tokens).toEqual([null, null]);

      await run(['add', 'x'], {});
      expect(read().tokens).toEqual(['gh-token', 'ghe-token']);

      process.env.GH_HOST = 'GHE.example.com';
      await run(['add', 'x'], { GH_HOST: 'ghe.example.com' });
      expect(read().tokens).toEqual(['gh-token', 'ghe-token']);
    })();

    resetCase();
    // propagates the exit code and rejects when the process cannot be spawned
    await (async () => {
      const run = createSkillsRunner(bin);
      process.env.TEST_EXIT = '3';
      await expect(run([], {})).resolves.toBe(3);
      await expect(run([], {}, path.join(dir, 'missing'))).rejects.toThrow(
        /ENOENT/,
      );
    })();
  });
  it('escapes control characters from installer output before printing, one line per skill', async () => {
    const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-output-'));
    const stdout = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    try {
      const fakeBin = path.join(outputDir, 'fake.js');
      const run = (script: string) => {
        fs.writeFileSync(fakeBin, script);
        return createSkillsRunner(fakeBin)([], {});
      };

      // One line per skill of a JSON result, with control characters escaped.
      await run(
        `console.log(JSON.stringify([{name: "x", status: "failed", error: "\\x1b[2J"}, {name: "y", status: "installed"}]));`,
      );
      expect(stdout.mock.calls.map(call => call[0]).join('')).toBe(
        'x: failed (\\x1b[2J)\nInstalled y\n',
      );

      // Output that is not the expected JSON passes through line by line.
      stdout.mockClear();
      await run(`console.log("first \\x1b[2J line");console.log("second");`);
      expect(stdout.mock.calls.map(call => call[0]).join('')).toBe(
        'first \\x1b[2J line\nsecond\n',
      );
    } finally {
      stdout.mockRestore();
      fs.rmSync(outputDir, { recursive: true, force: true });
    }
  });
});

describe('formatSkillsJson', () => {
  it('summarizes the result of skills add --json and passes other output through', () => {
    expect(
      formatSkillsJson(
        JSON.stringify([
          { name: 'a', status: 'installed' },
          { name: 'b', status: 'failed', error: 'EACCES' },
          { name: 'c', status: 'skipped' },
        ]),
      ),
    ).toBe('Installed a\nb: failed (EACCES)\nc: skipped');
    expect(formatSkillsJson('not json')).toBe('not json');
    expect(formatSkillsJson('{"a":1}')).toBe('{"a":1}');
  });
});

describe('assertSkillsNodeVersion', () => {
  it('accepts Node.js 22.20.0 and later and rejects older versions with a clear message', () => {
    expect(() => assertSkillsNodeVersion('22.20.0')).not.toThrow();
    expect(() => assertSkillsNodeVersion('22.21.1')).not.toThrow();
    expect(() => assertSkillsNodeVersion('24.0.0')).not.toThrow();
    expect(() => assertSkillsNodeVersion('22.19.9')).toThrow(
      /Node\.js 22\.20\.0 or later.*22\.19\.9/,
    );
    expect(() => assertSkillsNodeVersion('20.11.0')).toThrow(/22\.20\.0/);
  });
});

describe('resolveSkillsBin', () => {
  it('resolves the skills binary from the installed package; plans local sources by their real path, once, without GH_HOST', async () => {
    // resolves the skills binary from the installed package
    await (async () => {
      const bin = resolveSkillsBin();
      expect(bin).toMatch(/skills[\\/]bin[\\/]cli\.mjs$/);
      expect(fs.existsSync(bin)).toBe(true);
    })();

    // plans local sources by their real path, once, without GH_HOST
    await (async () => {
      const local = (name: string, dir: string) => ({
        ref: `airesource:default/${name}`,
        name,
        status: 'selected' as const,
        via: 'scope' as const,
        reason: 'x',
        source: {
          repoUrl: dir,
          ref: '',
          installUrl: dir,
          localPath: dir,
        },
      });
      const invocations = planSkillsInvocations(
        [local('a', '/skills/a'), local('b', '/skills/a')],
        { agents: ['codex'], global: false },
      );
      expect(invocations).toHaveLength(1);
      expect(buildSkillsArgs(invocations[0])).toEqual([
        'add',
        '/skills/a',
        '-a',
        'codex',
        '-y',
        '--copy',
        '--json',
      ]);
      expect(invocations[0].env).toEqual({});
      expect(formatSkillsCommand(invocations[0])).toMatch(
        /^(DISABLE_TELEMETRY=1 )?skills add \/skills\/a -a codex -y --copy --json$/,
      );
    })();
  });
});
