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
  buildHookCommand,
  HOOK_MARKER,
  HookAgent,
  installHooks,
} from './installHooks';

describe('buildHookCommand', () => {
  it('quotes the node and script paths and passes the agent and instance', () => {
    expect(
      buildHookCommand({
        execPath: '/dir ai skills sync/node',
        scriptPath: '/bin/cli',
        agent: 'codex',
      }).displayCommand,
    ).toBe('backstage-cli ai skills sync --hook --agent codex');
    expect(
      buildHookCommand({
        execPath: '/usr/local/bin/node',
        scriptPath: '/repo/node_modules/@backstage/cli/bin/backstage-cli',
        agent: 'claude-code',
      }).command,
    ).toBe(
      '/usr/local/bin/node /repo/node_modules/@backstage/cli/bin/backstage-cli ai skills sync --hook --agent claude-code',
    );
    expect(
      buildHookCommand({
        execPath: '/Users/Jane Doe/n ode',
        scriptPath: "/Users/Jane Doe/it's/bin/backstage-cli",
        agent: 'claude-code',
        instance: 'my instance',
      }).command,
    ).toBe(
      "'/Users/Jane Doe/n ode' '/Users/Jane Doe/it'\\''s/bin/backstage-cli' ai skills sync --hook --agent claude-code --instance 'my instance'",
    );
    expect(
      buildHookCommand({
        execPath: '/bin/node',
        scriptPath: '/bin/backstage-cli',
        agent: 'claude-code',
        allowFileSources: true,
      }).command,
    ).toBe(
      '/bin/node /bin/backstage-cli ai skills sync --hook --agent claude-code --allow-file-sources',
    );
  });

  it('recognizes the command of every supported agent', () => {
    // This list is independent of HOOK_FILES, so a new agent cannot be
    // forgotten in the marker.
    for (const agent of ['claude-code', 'codex'] as const) {
      expect(
        HOOK_MARKER.test(
          buildHookCommand({
            execPath: '/bin/node',
            scriptPath: '/bin/cli',
            agent,
          }).command,
        ),
      ).toBe(true);
    }
  });

  it('recognizes commands with quoted paths and instance', () => {
    const { command } = buildHookCommand({
      execPath: '/opt/my node/bin/node',
      scriptPath: "/home/o'neil/cli dir/backstage-cli",
      agent: 'claude-code',
      instance: 'my instance',
      allowFileSources: true,
    });
    expect(command).toContain("'/opt/my node/bin/node'");
    expect(command).toContain("'my instance'");
    expect(HOOK_MARKER.test(command)).toBe(true);
  });
});

describe('installHooks', () => {
  let root: string;
  const base = () => ({
    rootDir: root,
    execPath: '/bin/node',
    scriptPath: '/bin/backstage-cli',
    exec: async () => {
      throw Object.assign(
        new Error(
          'fatal: not a git repository (or any of the parent directories): .git',
        ),
        { code: 128 },
      );
    },
  });
  const command = (agent: HookAgent, instance?: string) =>
    buildHookCommand({
      execPath: '/bin/node',
      scriptPath: '/bin/backstage-cli',
      agent,
      instance,
    }).command;
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-hooks-'));
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('refuses an agent directory that is a symlink out of the repository', async () => {
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-hooks-out-'));
    try {
      fs.symlinkSync(outside, path.join(root, '.claude'));
      await expect(
        installHooks({ ...base(), agents: ['claude-code'] }),
      ).rejects.toThrow(/Refusing to install the hook/);
      await expect(
        installHooks({ ...base(), agents: ['claude-code'], dryRun: true }),
      ).rejects.toThrow(/symlink or resolves outside/);
      expect(fs.readdirSync(outside)).toEqual([]);
    } finally {
      fs.rmSync(outside, { recursive: true, force: true });
    }
  });

  it('creates the settings file with private permissions', async () => {
    const results = await installHooks({
      ...base(),
      agents: ['claude-code'],
    });

    expect(results).toEqual([
      expect.objectContaining({
        agent: 'claude-code',
        file: path.join(root, '.claude', 'settings.local.json'),
        written: true,
        displayCommand: expect.stringContaining(
          'ai skills sync --hook --agent claude-code',
        ),
        preservedSettings: 0,
      }),
    ]);
    expect(
      fs.statSync(path.join(root, '.claude/settings.local.json')).mode & 0o777,
    ).toBe(0o600);
    const text = read('.claude/settings.local.json');
    expect(text.endsWith('}\n')).toBe(true);
    expect(text).toContain('\n  "hooks": {');
    expect(JSON.parse(text)).toEqual({
      hooks: {
        SessionStart: [
          {
            matcher: 'startup|resume',
            hooks: [
              {
                type: 'command',
                command: command('claude-code'),
                timeout: 120,
              },
            ],
          },
        ],
      },
    });
  });
  it('leaves a symlink at an old temporary name untouched', async () => {
    const victim = path.join(root, 'victim.txt');
    fs.writeFileSync(victim, 'untouched');
    fs.mkdirSync(path.join(root, '.claude'));
    const file = path.join(root, '.claude', 'settings.local.json');
    fs.writeFileSync(file, '{"model":"x"}\n', { mode: 0o600 });
    fs.symlinkSync(victim, `${file}.${process.pid}.tmp`);

    await installHooks({ ...base(), agents: ['claude-code'] });

    expect(fs.readFileSync(victim, 'utf8')).toBe('untouched');
    expect(JSON.parse(read('.claude/settings.local.json')).model).toBe('x');
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(
      fs
        .readdirSync(path.join(root, '.claude'))
        .filter(name => name.endsWith('.tmp') && name.includes('.')),
    ).toEqual([`settings.local.json.${process.pid}.tmp`]);
  });
  it('merges into an empty file and keeps other settings and hooks', async () => {
    fs.mkdirSync(path.join(root, '.claude'));
    fs.writeFileSync(path.join(root, '.claude/settings.local.json'), '  \n');
    await installHooks({ ...base(), agents: ['claude-code'] });
    expect(
      JSON.parse(read('.claude/settings.local.json')).hooks.SessionStart,
    ).toHaveLength(1);

    const other = { type: 'command', command: 'echo hi' };
    fs.writeFileSync(
      path.join(root, '.claude/settings.local.json'),
      JSON.stringify({
        permissions: { allow: ['Bash(ls)'] },
        hooks: {
          PreToolUse: [{ matcher: 'Bash', hooks: [other] }],
          SessionStart: [
            { matcher: 'clear', hooks: [other] },
            {
              matcher: 'startup',
              hooks: [
                other,
                {
                  type: 'command',
                  command: 'old ai skills sync --hook --agent claude-code',
                },
              ],
            },
          ],
        },
      }),
    );
    fs.chmodSync(path.join(root, '.claude/settings.local.json'), 0o600);
    await installHooks({
      ...base(),
      agents: ['claude-code'],
      instance: 'prod',
    });

    expect(
      fs.statSync(path.join(root, '.claude/settings.local.json')).mode & 0o777,
    ).toBe(0o600);

    expect(JSON.parse(read('.claude/settings.local.json'))).toEqual({
      permissions: { allow: ['Bash(ls)'] },
      hooks: {
        PreToolUse: [{ matcher: 'Bash', hooks: [other] }],
        SessionStart: [
          { matcher: 'clear', hooks: [other] },
          {
            matcher: 'startup',
            hooks: [
              other,
              {
                type: 'command',
                command: 'old ai skills sync --hook --agent claude-code',
              },
            ],
          },
          {
            matcher: 'startup|resume',
            hooks: [
              {
                type: 'command',
                command: command('claude-code', 'prod'),
                timeout: 120,
              },
            ],
          },
        ],
      },
    });
  });
  it('is idempotent', async () => {
    await installHooks({ ...base(), agents: ['claude-code'] });
    const first = read('.claude/settings.local.json');
    await installHooks({ ...base(), agents: ['claude-code'] });

    expect(read('.claude/settings.local.json')).toBe(first);
    expect(JSON.parse(first).hooks.SessionStart).toHaveLength(1);
    expect(fs.readdirSync(path.join(root, '.claude'))).toEqual([
      'settings.local.json',
    ]);
  });

  it('fails without writing for invalid files and unsupported agents', async () => {
    fs.mkdirSync(path.join(root, '.claude'));
    const file = path.join(root, '.claude/settings.local.json');
    const cases: Array<[string, string]> = [
      ['{ not json', 'is not valid JSON'],
      ['[]', 'must contain a JSON object'],
      ['{"hooks": []}', '"hooks" must be an object'],
      [
        '{"hooks": {"SessionStart": {}}}',
        '"hooks.SessionStart" must be an array',
      ],
      [
        '{"hooks": {"SessionStart": [{"matcher": "a"}]}}',
        'each "hooks.SessionStart" entry must have a "hooks" array',
      ],
    ];
    for (const [content, message] of cases) {
      fs.writeFileSync(file, content);
      await expect(
        installHooks({ ...base(), agents: ['claude-code'] }),
      ).rejects.toThrow(message);
      expect(fs.readFileSync(file, 'utf8')).toBe(content);
    }

    fs.rmSync(file);
    for (const agent of ['constructor', '__proto__', 'toString', 'cursor']) {
      await expect(
        installHooks({ ...base(), agents: [agent, agent] }),
      ).rejects.toThrow(
        `hooks are not supported for ${agent} yet. Supported agents:`,
      );
    }
    await expect(
      installHooks({ ...base(), agents: ['claude-code', 'cursor'] }),
    ).rejects.toThrow('hooks are not supported for cursor yet');
    expect(fs.existsSync(file)).toBe(false);

    await expect(
      installHooks({ ...base(), agents: ['codex', 'cursor'] }),
    ).rejects.toThrow('hooks are not supported for cursor yet');
    expect(fs.existsSync(path.join(root, '.codex'))).toBe(false);

    for (const instance of ['--evil', 'a b', 'x;y', '']) {
      await expect(
        installHooks({ ...base(), agents: ['claude-code'], instance }),
      ).rejects.toThrow('--instance');
    }
    expect(fs.existsSync(file)).toBe(false);
  });
  it('does not write on a dry run but reports the result', async () => {
    const results = await installHooks({
      ...base(),
      agents: ['claude-code'],
      dryRun: true,
    });

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      written: false,
      json: expect.stringContaining(command('claude-code')),
    });
    expect(fs.existsSync(path.join(root, '.claude'))).toBe(false);
  });

  it('excludes the file from git unless ignored', async () => {
    const exclude = path.join(root, '.git', 'info', 'exclude');
    const fake = (ignored: boolean, overridden = false) =>
      jest.fn(async (_file: string, args: string[]) => {
        if (args.includes('check-ignore')) {
          const excluded = fs.readFileSync(exclude, 'utf8').includes('/.');
          if (ignored || (excluded && !overridden)) return { stdout: '' };
          throw Object.assign(new Error('not ignored'), { code: 1 });
        }
        if (args.includes('--git-path')) return { stdout: `${exclude}\n` };
        throw Object.assign(new Error('not tracked'), { code: 1 });
      });
    fs.mkdirSync(path.dirname(exclude), { recursive: true });
    fs.writeFileSync(exclude, '# existing');

    const ignoredExec = fake(true);
    let [result] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec: ignoredExec,
    });
    expect(result.excludedFrom).toBeUndefined();
    expect(fs.readFileSync(exclude, 'utf8')).toBe('# existing');

    const exec = fake(false);
    [result] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec,
    });
    expect(result.excludedFrom).toBe(exclude);
    expect(fs.readFileSync(exclude, 'utf8')).toBe(
      '# existing\n/.claude/settings.local.json\n',
    );
    expect(exec).toHaveBeenCalledWith(
      'git',
      [
        '-C',
        root,
        'check-ignore',
        '-q',
        path.join(root, '.claude', 'settings.local.json'),
      ],
      expect.objectContaining({
        env: expect.objectContaining({ LC_ALL: 'C' }),
      }),
    );
    expect(
      exec.mock.calls.filter(c => c[1].includes('check-ignore')),
    ).toHaveLength(2);

    // A .gitignore rule that overrides the exclude file is reported.
    fs.writeFileSync(exclude, '# existing');
    const [overridden] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec: fake(false, true),
    });
    expect(overridden.warnings).toEqual([
      expect.stringContaining('is still not ignored by git'),
    ]);
    const [again] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec: fake(false, true),
    });
    expect(again.warnings).toEqual(overridden.warnings);
    expect(fs.readFileSync(exclude, 'utf8')).toBe(
      '# existing\n/.claude/settings.local.json\n',
    );

    // Not inside a git repository: nothing is excluded and nothing fails.
    const notRepo = jest.fn(async () => {
      throw Object.assign(
        new Error(
          'fatal: not a git repository (or any of the parent directories): .git',
        ),
        { code: 128 },
      );
    });
    [result] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec: notRepo,
    });
    expect(result.written).toBe(true);
    expect(result.excludedFrom).toBeUndefined();

    // A dry run does not change anything in git.
    const dry = fake(false);
    await installHooks({
      ...base(),
      agents: ['claude-code'],
      dryRun: true,
      exec: dry,
    });
    expect(dry).not.toHaveBeenCalledWith(
      'git',
      expect.arrayContaining(['check-ignore']),
    );
  });
  it('installs Codex with a trust reminder and replaces its hook', async () => {
    const results = await installHooks({
      ...base(),
      agents: ['claude-code', 'codex'],
      instance: 'prod',
    });

    expect(results.map(r => [r.agent, path.relative(root, r.file)])).toEqual([
      ['claude-code', path.join('.claude', 'settings.local.json')],
      ['codex', path.join('.codex', 'hooks.json')],
    ]);
    expect(results[0].notice).toBeUndefined();
    expect(results[1].notice).toContain('/hooks');
    const first = read('.codex/hooks.json');
    expect(JSON.parse(first)).toEqual({
      hooks: {
        SessionStart: [
          {
            matcher: 'startup|resume',
            hooks: [
              {
                type: 'command',
                command: command('codex', 'prod'),
                timeout: 120,
              },
            ],
          },
        ],
      },
    });

    // Existing hooks and other settings are kept, and our entry is replaced.
    const other = { type: 'command', command: 'echo hi' };
    const parsed = JSON.parse(first);
    parsed.hooks.Stop = [{ hooks: [other] }];
    fs.writeFileSync(
      path.join(root, '.codex/hooks.json'),
      JSON.stringify(parsed),
    );
    await installHooks({ ...base(), agents: ['codex'], instance: 'prod' });
    expect(JSON.parse(read('.codex/hooks.json'))).toEqual(parsed);

    fs.writeFileSync(path.join(root, '.codex/hooks.json'), '{nope');
    await expect(
      installHooks({ ...base(), agents: ['claude-code', 'codex'] }),
    ).rejects.toThrow('.codex/hooks.json');
  });
  it('refuses tracked files before writing anything', async () => {
    const tracked = path.join(root, '.codex', 'hooks.json');
    const exec = jest.fn(async (_file: string, args: string[]) => {
      if (args.includes('ls-files') && args.includes(tracked)) {
        return { stdout: `${tracked}\n` };
      }
      throw Object.assign(new Error('nope'), { code: 1 });
    });

    await expect(
      installHooks({ ...base(), agents: ['claude-code', 'codex'], exec }),
    ).rejects.toThrow(/\.codex\/hooks\.json is tracked by git/);
    expect(fs.existsSync(path.join(root, '.claude'))).toBe(false);
    expect(fs.existsSync(tracked)).toBe(false);
    expect(exec).toHaveBeenCalledWith(
      'git',
      ['-C', root, 'ls-files', '--error-unmatch', '--', tracked],
      expect.objectContaining({
        env: expect.objectContaining({ LC_ALL: 'C' }),
      }),
    );
  });

  it('fails closed on git errors and reports exclude failures and partial writes', async () => {
    const broken = async () => {
      throw Object.assign(new Error('git missing'), { code: 'ENOENT' });
    };
    await expect(
      installHooks({ ...base(), agents: ['claude-code'], exec: broken }),
    ).rejects.toThrow('Could not check whether');
    expect(fs.existsSync(path.join(root, '.claude'))).toBe(false);
    const checkBroken = async (_file: string, args: string[]) => {
      if (args.includes('ls-files'))
        throw Object.assign(new Error('not tracked'), { code: 1 });
      throw Object.assign(new Error('git disappeared'), { code: 'ENOENT' });
    };
    const [result] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec: checkBroken,
    });
    expect(result.warnings).toEqual([
      expect.stringContaining('git disappeared'),
    ]);
    const original = fs.renameSync;
    const rename = jest.spyOn(fs, 'renameSync');
    rename.mockImplementation((from, to) => {
      if (String(to).includes('.codex')) throw new Error('disk full');
      return original(from, to);
    });
    try {
      await expect(
        installHooks({ ...base(), agents: ['claude-code', 'codex'] }),
      ).rejects.toThrow('disk full. Already installed: claude-code');
      expect(
        fs.existsSync(path.join(root, '.claude/settings.local.json')),
      ).toBe(true);
    } finally {
      rename.mockRestore();
    }
  });

  it('fails closed on git fatals other than not being a repository', async () => {
    const dubious = async () => {
      throw Object.assign(
        new Error('fatal: detected dubious ownership in repository'),
        { code: 128 },
      );
    };
    await expect(
      installHooks({ ...base(), agents: ['claude-code'], exec: dubious }),
    ).rejects.toThrow('Could not check whether');
    expect(fs.existsSync(path.join(root, '.claude'))).toBe(false);

    // The same fatal while excluding the file is reported as a warning.
    const checkDubious = async (_file: string, args: string[]) => {
      if (args.includes('ls-files'))
        throw Object.assign(new Error('not tracked'), { code: 1 });
      throw Object.assign(
        new Error('fatal: detected dubious ownership in repository'),
        { code: 128 },
      );
    };
    const [result] = await installHooks({
      ...base(),
      agents: ['claude-code'],
      exec: checkDubious,
    });
    expect(result.written).toBe(true);
    expect(result.warnings).toEqual([
      expect.stringContaining('dubious ownership'),
    ]);
  });

  it('preserves unrelated commands and empty groups while replacing generated hooks', async () => {
    fs.mkdirSync(path.join(root, '.claude'));
    const file = path.join(root, '.claude', 'settings.local.json');
    const unrelated = { command: 'echo ai skills sync --hook --agent cursor' };
    fs.writeFileSync(
      file,
      JSON.stringify({
        hooks: {
          SessionStart: [
            { matcher: 'empty', hooks: [] },
            { hooks: [unrelated, { command: command('claude-code') }] },
          ],
        },
      }),
    );
    await installHooks({ ...base(), agents: ['claude-code'] });
    const groups = JSON.parse(fs.readFileSync(file, 'utf8')).hooks.SessionStart;
    expect(groups).toHaveLength(3);
    expect(groups[0]).toEqual({ matcher: 'empty', hooks: [] });
    expect(groups[1].hooks).toEqual([unrelated]);
    expect(groups[2].hooks[0].command).toBe(command('claude-code'));
  });

  it('refuses Windows before writing', async () => {
    const platform = Object.getOwnPropertyDescriptor(process, 'platform')!;
    Object.defineProperty(process, 'platform', { value: 'win32' });
    try {
      await expect(
        installHooks({ ...base(), agents: ['codex'] }),
      ).rejects.toThrow('POSIX platforms, not Windows');
      expect(fs.existsSync(path.join(root, '.codex'))).toBe(false);
    } finally {
      Object.defineProperty(process, 'platform', platform);
    }
  });

  it('adds the Codex hook file to the git exclude list', async () => {
    const exclude = path.join(root, '.git', 'info', 'exclude');
    const exec = jest.fn(async (_file: string, args: string[]) => {
      if (args.includes('--git-path')) return { stdout: `${exclude}\n` };
      if (
        args.includes('check-ignore') &&
        fs.existsSync(exclude) &&
        fs
          .readFileSync(exclude, 'utf8')
          .split('\n')
          .includes('/.codex/hooks.json')
      )
        return { stdout: '' };
      throw Object.assign(new Error('no'), { code: 1 });
    });
    const [result] = await installHooks({ ...base(), agents: ['codex'], exec });
    expect(result.excludedFrom).toBe(exclude);
    expect(fs.readFileSync(exclude, 'utf8')).toBe('/.codex/hooks.json\n');
  });
});
