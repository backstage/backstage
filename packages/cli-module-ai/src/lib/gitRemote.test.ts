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
  getKnownRefs,
  getMainCheckoutRoot,
  getOriginUrl,
  getRepoRoot,
  getRepoPrefix,
  isManagedWithinSameRepo,
  parseCatalogFileFolder,
  parseFileLocationFolder,
  parseSourceLocationFolder,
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
    })();

    // rejects remotes that do not parse, pointing at --entity
    await (async () => {
      expect(() => repoUrlFromRemote('')).toThrow(/--entity/);
      expect(() => repoUrlFromRemote('nonsense')).toThrow(/--entity/);
    })();
  });
});

describe('getRepoPrefix', () => {
  it('returns the folder without a trailing slash, empty at the root', async () => {
    const exec = jest.fn().mockResolvedValue({ stdout: 'packages/a/\n' });
    await expect(getRepoPrefix('/work', exec)).resolves.toBe('packages/a');
    expect(exec).toHaveBeenCalledWith('git', ['rev-parse', '--show-prefix'], {
      cwd: '/work',
    });
    await expect(
      getRepoPrefix('/work', jest.fn().mockResolvedValue({ stdout: '\n' })),
    ).resolves.toBe('');
    await expect(
      getRepoPrefix(
        '/work',
        jest.fn().mockRejectedValue(new Error('not a repo')),
      ),
    ).rejects.toThrow(/not a repo.*--entity/);
  });
});

describe('parseCatalogFileFolder', () => {
  const repo = 'https://github.com/acme/mono';

  it('returns the possible folders of the catalog file for each ref split; returns undefined for other repos, folders, other shapes and file locations', async () => {
    // returns the possible folders of the catalog file for each ref split
    await (async () => {
      expect(
        parseCatalogFileFolder(`url:${repo}/blob/main/catalog-info.yaml`, repo),
      ).toEqual([[]]);
      expect(
        parseCatalogFileFolder(
          `url:${repo}/blob/main/services/api/catalog-info.yaml?raw=1`,
          repo,
        ),
      ).toEqual([['services', 'api'], ['api']]);
      expect(
        parseCatalogFileFolder(`url:${repo}/tree/feature/x/svc/c.yaml`, repo),
      ).toEqual([['x', 'svc'], ['svc']]);
      expect(
        parseCatalogFileFolder(
          `URL:${repo.toUpperCase()}/blob/main/a/c.yaml`,
          repo,
        ),
      ).toEqual([['a']]);
      expect(
        parseCatalogFileFolder(
          'url:https://gitlab.com/g/sub/repo/-/blob/main/svc/catalog-info.yaml',
          'https://gitlab.com/g/sub/repo',
        ),
      ).toEqual([['svc']]);
    })();

    // returns undefined for other repos, folders, other shapes and file locations
    await (async () => {
      expect(
        parseCatalogFileFolder(`url:${repo}-other/blob/main/a/c.yaml`, repo),
      ).toBeUndefined();
      expect(
        parseCatalogFileFolder(`url:${repo}/blob/main/a/`, repo),
      ).toBeUndefined();
      expect(
        parseCatalogFileFolder(`url:${repo}/blob/catalog-info.yaml`, repo),
      ).toBeUndefined();
      expect(
        parseCatalogFileFolder(`url:${repo}/raw/main/c.yaml`, repo),
      ).toBeUndefined();
      expect(
        parseCatalogFileFolder('file:/work/repo/catalog-info.yaml', repo),
      ).toBeUndefined();
      expect(parseCatalogFileFolder('', repo)).toBeUndefined();
    })();
  });
});

describe('parseSourceLocationFolder with known refs', () => {
  const repo = 'https://github.com/a/b';
  const at = (path: string, refs?: string[]) =>
    parseSourceLocationFolder(`url:${repo}/tree/${path}`, repo, refs);

  it('splits the ref from the path using the longest known ref', () => {
    expect(at('main/services/api')).toEqual([['services', 'api'], ['api']]);
    expect(at('main/services/api', ['main'])).toEqual([['services', 'api']]);
    expect(at('main/services/api', ['main', 'main/services'])).toEqual([
      ['api'],
    ]);
    expect(at('feature/x', ['feature/x'])).toEqual([[]]);
    // No known ref matches, so every split is returned.
    expect(at('main/services/api', ['dev'])).toEqual([
      ['services', 'api'],
      ['api'],
    ]);
    expect(
      parseCatalogFileFolder(`url:${repo}/blob/main/a/b/c.yaml`, repo, [
        'main',
      ]),
    ).toEqual([['a', 'b']]);
  });
});

describe('getKnownRefs', () => {
  it('lists branches, tags and origin branches without their prefixes', async () => {
    const exec = jest.fn().mockResolvedValue({
      stdout: [
        'refs/heads/main',
        'refs/heads/feature/x',
        'refs/tags/v1',
        'refs/remotes/origin/HEAD',
        'refs/remotes/origin/main',
        'refs/remotes/origin/dev',
        '',
      ].join('\n'),
    });
    await expect(getKnownRefs('/work', exec)).resolves.toEqual([
      'main',
      'feature/x',
      'v1',
      'dev',
    ]);
    await expect(
      getKnownRefs('/work', jest.fn().mockRejectedValue(new Error('no git'))),
    ).resolves.toEqual([]);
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

describe('parseFileLocationFolder', () => {
  it('returns the folder relative to the first root containing the file', () => {
    const roots = ['/work/wt', '/work/main'];
    expect(
      parseFileLocationFolder('file:/work/main/svc/api/c.yaml', roots),
    ).toEqual(['svc', 'api']);
    expect(parseFileLocationFolder('file:/work/wt/c.yaml', roots)).toEqual([]);
    expect(parseFileLocationFolder('file:/work/mainx/c.yaml', roots)).toBe(
      undefined,
    );
    expect(parseFileLocationFolder('file:/elsewhere/c.yaml', roots)).toBe(
      undefined,
    );
    expect(parseFileLocationFolder('file:c.yaml', roots)).toBe(undefined);
    expect(parseFileLocationFolder('url:https://x/y', roots)).toBe(undefined);
    expect(
      parseFileLocationFolder('file:/work/main/svc/api', roots, {
        isFolder: true,
      }),
    ).toEqual(['svc', 'api']);
  });
});

describe('isManagedWithinSameRepo', () => {
  const repo = 'https://github.com/acme/mono';
  const roots = ['/work/wt', '/work/main'];

  it('requires the managed-by location in the same repo or checkout', () => {
    const source = `url:${repo}/tree/main/svc`;
    expect(
      isManagedWithinSameRepo(source, `url:${repo}/blob/main/c.yaml`, repo, []),
    ).toBe(true);
    expect(
      isManagedWithinSameRepo(
        source,
        'url:https://github.com/acme/other/blob/main/c.yaml',
        repo,
        [],
      ),
    ).toBe(false);
    expect(
      isManagedWithinSameRepo(source, 'file:/work/main/c.yaml', repo, roots),
    ).toBe(false);
    // Dot segments, plain or percent-encoded, escape to another repository.
    for (const escaped of [
      `url:${repo}/../../attacker/catalog/blob/main/c.yaml`,
      `url:${repo}/%2e%2e/%2E%2E/attacker/catalog/blob/main/c.yaml`,
      `url:${repo}/blob/main/..%2F..%2Fattacker/c.yaml`,
      `url:${repo}/blob/main/..\\..\\attacker/c.yaml`,
    ]) {
      expect(isManagedWithinSameRepo(source, escaped, repo, [])).toBe(false);
    }

    const fileSource = 'file:/work/main/svc';
    expect(
      isManagedWithinSameRepo(
        fileSource,
        'file:/work/main/c.yaml',
        repo,
        roots,
      ),
    ).toBe(true);
    // A linked worktree and its main checkout are the same checkout.
    expect(
      isManagedWithinSameRepo(fileSource, 'file:/work/wt/c.yaml', repo, roots),
    ).toBe(true);
    expect(
      isManagedWithinSameRepo(
        'file:/work/wt/svc',
        'file:/work/main/c.yaml',
        repo,
        roots,
      ),
    ).toBe(true);
    expect(
      isManagedWithinSameRepo(fileSource, 'file:/else/c.yaml', repo, roots),
    ).toBe(false);
    expect(
      isManagedWithinSameRepo(
        fileSource,
        `url:${repo}/blob/main/c.yaml`,
        repo,
        roots,
      ),
    ).toBe(false);
  });
});

describe('parseSourceLocationFolder', () => {
  const repo = 'https://github.com/acme/mono';

  it('returns the possible folders of a tree location, for GitHub and GitLab; decodes percent-encoded segments to match checkout folders; rejects other repositories and unsupported shapes', async () => {
    // returns the possible folders of a tree location, for GitHub and GitLab
    await (async () => {
      expect(
        parseSourceLocationFolder(`url:${repo}/tree/main/svc/api`, repo),
      ).toEqual([['svc', 'api'], ['api']]);
      expect(parseSourceLocationFolder(`url:${repo}/tree/main`, repo)).toEqual([
        [],
      ]);
      expect(
        parseSourceLocationFolder(`url:${repo}/-/tree/main/svc`, repo),
      ).toEqual([['svc']]);
      expect(
        parseSourceLocationFolder(`url:${repo}/tree/main/svc?x=1#y`, repo),
      ).toEqual([['svc']]);
    })();

    // decodes percent-encoded segments to match checkout folders
    await (async () => {
      expect(
        parseSourceLocationFolder(`url:${repo}/tree/main/my%20service`, repo),
      ).toEqual([['my service']]);
      expect(
        parseSourceLocationFolder(`url:${repo}/tree/main/bad%zz`, repo),
      ).toEqual([['bad%zz']]);
      expect(
        parseSourceLocationFolder(
          `url:${repo}/tree/rel%2F1/my%20service`,
          repo,
          ['rel/1'],
        ),
      ).toBeDefined();
    })();

    // rejects other repositories and unsupported shapes
    await (async () => {
      expect(
        parseSourceLocationFolder(
          'url:https://github.com/acme/other/tree/main/a',
          repo,
        ),
      ).toBeUndefined();
      expect(
        parseSourceLocationFolder(`url:${repo}/issues/1`, repo),
      ).toBeUndefined();
      expect(parseSourceLocationFolder(`file:/work/svc`, repo)).toBeUndefined();
    })();
  });
});
