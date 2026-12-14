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

import {
  getDefaultBranch,
  getMainCheckoutRoot,
  getOriginUrl,
  getRepoRoot,
  repoUrlFromRemote,
} from './gitRemote';

describe('repoUrlFromRemote', () => {
  it('normalizes ssh, https and .git remotes, GitLab subgroups and Enterprise hosts; rejects remotes that do not parse, pointing at --entity', async () => {
    // normalizes ssh, https and .git remotes, GitLab subgroups and Enterprise hosts
    await (async () => {
      expect(repoUrlFromRemote('git@github.com:backstage/backstage.git')).toBe(
        'https://github.com/backstage/backstage',
      );
      expect(repoUrlFromRemote('https://github.acme.com/org/repo.git\n')).toBe(
        'https://github.acme.com/org/repo',
      );
      expect(repoUrlFromRemote('git@gitlab.com:group/sub/repo.git')).toBe(
        'https://gitlab.com/group/sub/repo',
      );
      // keeps an HTTPS port, drops an SSH transport port
      expect(
        repoUrlFromRemote('https://gitlab.example.com:8443/group/repo.git'),
      ).toBe('https://gitlab.example.com:8443/group/repo');
      expect(
        repoUrlFromRemote('ssh://git@gitlab.example.com:2222/group/repo.git'),
      ).toBe('https://gitlab.example.com/group/repo');
    })();

    // rejects remotes that do not parse, pointing at --entity
    await (async () => {
      expect(() => repoUrlFromRemote('')).toThrow(/--entity/);
      expect(() => repoUrlFromRemote('nonsense')).toThrow(/--entity/);
      // A control character in the remote is escaped, not printed raw.
      expect(() => repoUrlFromRemote('\u001bnonsense')).toThrow(
        /\\x1bnonsense/,
      );
    })();
  });
});

describe('getOriginUrl', () => {
  it('returns the trimmed origin URL and asks git for the origin remote; fails with guidance when there is no origin remote', async () => {
    // returns the trimmed origin URL and asks git for the origin remote
    await (async () => {
      const exec = jest
        .fn()
        .mockResolvedValue({ stdout: 'git@github.com:a/b.git\n' });
      await expect(getOriginUrl('/work', exec)).resolves.toBe(
        'git@github.com:a/b.git',
      );
      expect(exec).toHaveBeenCalledWith(
        'git',
        ['remote', 'get-url', 'origin'],
        {
          cwd: '/work',
        },
      );
    })();

    // fails with guidance when there is no origin remote
    await (async () => {
      const exec = jest.fn().mockRejectedValue(new Error('No such remote'));
      await expect(getOriginUrl('/work', exec)).rejects.toThrow(
        /Could not read the "origin" git remote \(No such remote\).*--entity/,
      );
      // Git output embedded in the error is escaped.
      const noisy = jest
        .fn()
        .mockRejectedValue(new Error('fatal: \u0007 not a git repository'));
      await expect(getOriginUrl('/work', noisy)).rejects.toThrow(
        /\\x07 not a git repository/,
      );
      const empty = jest.fn().mockResolvedValue({ stdout: '  \n' });
      await expect(getOriginUrl('/work', empty)).rejects.toThrow(/--entity/);
    })();
  });
});

describe('getRepoRoot', () => {
  it('returns the trimmed top-level directory, or undefined outside a repository', async () => {
    const exec = jest.fn().mockResolvedValue({ stdout: '/work/repo\n' });
    await expect(getRepoRoot('/work', exec)).resolves.toBe('/work/repo');
    expect(exec).toHaveBeenCalledWith('git', ['rev-parse', '--show-toplevel'], {
      cwd: '/work',
    });

    const notARepo = jest.fn().mockRejectedValue(new Error('not a git repo'));
    await expect(getRepoRoot('/work', notARepo)).resolves.toBeUndefined();
    const empty = jest.fn().mockResolvedValue({ stdout: '\n' });
    await expect(getRepoRoot('/work', empty)).resolves.toBeUndefined();
  });
});

describe('getMainCheckoutRoot', () => {
  it('returns the parent of the common git directory, also for worktrees', async () => {
    const exec = (stdout: string) => jest.fn().mockResolvedValue({ stdout });
    await expect(
      getMainCheckoutRoot('/work', exec('/work/main/.git\n')),
    ).resolves.toBe('/work/main');
    await expect(
      getMainCheckoutRoot('/work', exec('/bare/repo.git\n')),
    ).resolves.toBe(undefined);
    await expect(
      getMainCheckoutRoot(
        '/work',
        jest.fn().mockRejectedValue(new Error('no git')),
      ),
    ).resolves.toBe(undefined);
  });
});

describe('getDefaultBranch', () => {
  it('strips the remote from origin/HEAD; fails with guidance when it is not set', async () => {
    const exec = jest.fn().mockResolvedValue({ stdout: 'origin/main\n' });
    await expect(getDefaultBranch('/work', exec)).resolves.toBe('main');
    expect(exec).toHaveBeenCalledWith(
      'git',
      ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'],
      { cwd: '/work' },
    );
    const slashed = jest.fn().mockResolvedValue({ stdout: 'origin/rel/1.x\n' });
    await expect(getDefaultBranch('/work', slashed)).resolves.toBe('rel/1.x');

    const unset = jest.fn().mockRejectedValue(new Error('not a symbolic ref'));
    await expect(getDefaultBranch('/work', unset)).rejects.toThrow(
      /not a symbolic ref.*set-head origin --auto/,
    );
    // Git output embedded in the error is escaped.
    const noisy = jest
      .fn()
      .mockRejectedValue(new Error('fatal: \u0007 no such ref'));
    await expect(getDefaultBranch('/work', noisy)).rejects.toThrow(
      /\\x07 no such ref/,
    );
    const empty = jest.fn().mockResolvedValue({ stdout: '\n' });
    await expect(getDefaultBranch('/work', empty)).rejects.toThrow(
      /set-head origin --auto/,
    );
  });
});
