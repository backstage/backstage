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
  createHostKindResolver,
  gitHubHostFromEnv,
  parseSkillSource,
  type ParseSkillSourceOptions,
} from './skillSource';

describe('parseSkillSource', () => {
  it('parses GitHub, Enterprise and GitLab tree URLs and tells them apart by what is known about the host', async () => {
    // parses GitHub, Enterprise and GitLab tree URLs into the skill tree URL
    await (async () => {
      expect(
        parseSkillSource(
          'url:https://github.com/acme/skills/tree/main/skills/frontend-design',
        ),
      ).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://github.com/acme/skills',
          ref: 'main',
          installUrl:
            'https://github.com/acme/skills/tree/main/skills/frontend-design',
        },
      });
      // Trailing slash is dropped; Enterprise hosts need GH_HOST for skills.
      expect(
        parseSkillSource('url:https://github.acme.com/o/r/tree/v1/a/b/c/'),
      ).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://github.acme.com/o/r',
          ref: 'v1',
          installUrl: 'https://github.acme.com/o/r/tree/v1/a/b/c',
          ghHost: 'github.acme.com',
        },
      });
      // GitLab hosts are recognized by the "/-/tree/" marker and need no GH_HOST.
      expect(
        parseSkillSource(
          'url:https://gitlab.acme.com/group/sub/repo/-/tree/v1.2/ai/skills/lint/',
        ),
      ).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://gitlab.acme.com/group/sub/repo',
          ref: 'v1.2',
          installUrl:
            'https://gitlab.acme.com/group/sub/repo/-/tree/v1.2/ai/skills/lint',
        },
      });
    })();

    // finds the GitLab marker when a repository path has a segment named tree
    await (async () => {
      const hostKind = createHostKindResolver({
        gitLabHosts: ['gitlab.acme.com'],
      });
      expect(
        parseSkillSource(
          'url:https://gitlab.acme.com/group/sub/tree/repo/-/tree/main/skills/a',
          { hostKind },
        ),
      ).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://gitlab.acme.com/group/sub/tree/repo',
          ref: 'main',
          installUrl:
            'https://gitlab.acme.com/group/sub/tree/repo/-/tree/main/skills/a',
        },
      });
      // On github.com a "/-/tree/" in the skill path is not a marker.
      expect(
        parseSkillSource(
          'url:https://github.com/acme/tree/tree/main/x/-/tree/y',
        ),
      ).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://github.com/acme/tree',
          ref: 'main',
          installUrl: 'https://github.com/acme/tree/tree/main/x/-/tree/y',
        },
      });
    })();

    // tells GitHub Enterprise and GitLab URLs apart by what is known about the host
    await (async () => {
      const location = 'url:https://git.acme.com/o/r/tree/main/x/-/tree/y/z';
      const gitHub = createHostKindResolver({ gitHubHosts: ['git.acme.com'] });
      expect(parseSkillSource(location, { hostKind: gitHub })).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://git.acme.com/o/r',
          ref: 'main',
          installUrl: 'https://git.acme.com/o/r/tree/main/x/-/tree/y/z',
          ghHost: 'git.acme.com',
        },
      });
      // GH_HOST makes skills read the host as GitHub, whatever the config says.
      expect(
        parseSkillSource(location, {
          hostKind: createHostKindResolver({
            ghHost: 'git.acme.com',
            gitLabHosts: ['git.acme.com'],
          }),
        }),
      ).toMatchObject({ ok: true, source: { ghHost: 'git.acme.com' } });
      const gitLab = createHostKindResolver({ gitLabHosts: ['git.acme.com'] });
      expect(parseSkillSource(location, { hostKind: gitLab })).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://git.acme.com/o/r/tree/main/x',
          ref: 'y',
          installUrl: 'https://git.acme.com/o/r/tree/main/x/-/tree/y/z',
        },
      });

      // An integration host that has a port is matched with its port.
      expect(
        parseSkillSource(
          'url:https://git.acme.com:8443/o/r/tree/main/x/-/tree/y/z',
          {
            hostKind: createHostKindResolver({
              gitLabHosts: ['git.acme.com:8443'],
            }),
          },
        ),
      ).toMatchObject({ ok: true, source: { ref: 'y' } });

      const reason = (value: string, options: ParseSkillSourceOptions = {}) => {
        const result = parseSkillSource(value, options);
        if (result.ok) throw new Error('expected failure');
        return result.reason;
      };
      // An unknown host, or one that is listed as both, is not guessed.
      expect(reason(location)).toMatch(
        /GitHub Enterprise or a GitLab tree URL.*"git\.acme\.com".*integrations.*GH_HOST/,
      );
      expect(
        reason(location, {
          hostKind: createHostKindResolver({
            gitHubHosts: ['git.acme.com'],
            gitLabHosts: ['GIT.acme.com'],
          }),
          hostKindNote: 'the config could not be read',
        }),
      ).toMatch(/is not known.*\(the config could not be read\)$/);
      // A GitLab host needs the "/-/tree/" form.
      expect(
        reason('url:https://gitlab.com/o/r/tree/main/skills/s', {
          hostKind: gitLab,
        }),
      ).toMatch(/GitLab host.*"\/-\/tree\/"/);
      expect(
        reason('url:https://git.acme.com/o/r/tree/main/skills/s', {
          hostKind: gitLab,
        }),
      ).toMatch(/GitLab host/);
      // skills reads gitlab.com URLs with "/-/raw/" or "/-/archive/" as downloads.
      expect(
        reason('url:https://gitlab.com/o/r/-/tree/main/skills/-/raw/s', {
          hostKind: gitLab,
        }),
      ).toMatch(/\/-\/raw\/.*download/);
      // URLs that can only be read one way still work on unknown hosts.
      expect(
        parseSkillSource('url:https://git.acme.com/o/r/tree/main/skills/s'),
      ).toMatchObject({ ok: true, source: { ghHost: 'git.acme.com' } });
      expect(
        parseSkillSource('url:https://git.acme.com/g/s/r/-/tree/main/skills/s'),
      ).toMatchObject({
        ok: true,
        source: { repoUrl: 'https://git.acme.com/g/s/r' },
      });
    })();

    // rejects URLs on other hosts that skills would read as a GitHub repository
    await (async () => {
      const result = parseSkillSource(
        'url:https://gitlab.acme.com/g/r/-/tree/main/github.com/other/repo/tree/main/x',
      );
      expect(result).toEqual({
        ok: false,
        reason: expect.stringMatching(/github\.com\/<owner>\/<repo>/),
      });
      // A host name that ends in github.com counts too, with or without the
      // GitLab form, while a host that only starts with github.com does not.
      for (const location of [
        'url:https://notgithub.com/g/r/-/tree/main/skills/x',
        'url:https://evilgithub.com/o/r/tree/main/skills/x',
      ]) {
        expect(parseSkillSource(location).ok).toBe(false);
      }
      // skills reads URLs on a GitHub Enterprise host before that rule.
      expect(
        parseSkillSource(
          'url:https://ghe.acme.com/acme/skills/tree/main/skills/github.com/other/repo',
          {
            hostKind: createHostKindResolver({ gitHubHosts: ['ghe.acme.com'] }),
          },
        ),
      ).toMatchObject({ ok: true, source: { ghHost: 'ghe.acme.com' } });
      // An encoded SKILL.md file name is a file as well.
      expect(
        parseSkillSource('url:https://github.com/a/b/tree/main/s/SKILL%2Emd')
          .ok,
      ).toBe(false);
      expect(
        parseSkillSource('url:https://github.com.evil/o/r/tree/main/skills/x')
          .ok,
      ).toBe(true);
      expect(
        parseSkillSource('url:https://github.com/o/r/tree/main/skills/x').ok,
      ).toBe(true);
    })();

    // reads GH_HOST the way skills does
    await (async () => {
      expect(gitHubHostFromEnv(' GHE.acme.com ')).toBe('ghe.acme.com');
      expect(gitHubHostFromEnv('')).toBeUndefined();
      expect(gitHubHostFromEnv('ghe.acme.com:8443')).toBeUndefined();
      expect(gitHubHostFromEnv('ghe.acme.com/api')).toBeUndefined();
      expect(gitHubHostFromEnv('user@ghe.acme.com')).toBeUndefined();
    })();
  });

  it('decodes segments, rejects separators in them, and reports a reason for locations that cannot be installed', async () => {
    // rejects ref and path segments that contain a separator once decoded
    await (async () => {
      const reason = (location: string) => {
        const result = parseSkillSource(location);
        return result.ok ? undefined : result.reason;
      };
      // The URL parser already resolves "." and ".." segments, also when they
      // are encoded, so only encoded separators are left to reject.
      for (const encoded of ['a%2Fb', 'a%2fb', 'a%5Cb']) {
        expect(
          reason(`url:https://github.com/a/b/tree/main/skills/${encoded}/s`),
        ).toMatch(/segment "a(\/|\\\\)b".*not a valid ref or path segment/);
        expect(
          reason(`url:https://github.com/a/b/tree/v${encoded}/skills/s`),
        ).toBeDefined();
      }
      // A decoded NUL cannot be passed to a subprocess.
      expect(
        reason('url:https://github.com/a/b/tree/main/skills/a%00b/s'),
      ).toMatch(/not a valid ref or path segment/);
      expect(reason('url:https://github.com/a/b/tree/v%00/skills/s')).toMatch(
        /not a valid ref or path segment/,
      );
      // Decoded line terminators would make skills parse another directory.
      expect(
        reason('url:https://github.com/a/b/tree/main/skills/a%0Ab/s'),
      ).toMatch(/not a valid ref or path segment/);
      expect(reason('url:https://github.com/a/b/tree/v%0D1/skills/s')).toMatch(
        /not a valid ref or path segment/,
      );
      // Control characters are escaped, so that they cannot reach a terminal.
      expect(
        reason('url:https://github.com/a/b/tree/main/skills/a%1B%2Fb/s'),
      ).toContain('"a\\u001b/b"');
      // Valid segments are installed as decoded, joined by single slashes.
      expect(
        parseSkillSource('url:https://github.com/a/b/tree/v1/my%20skills/s'),
      ).toMatchObject({
        ok: true,
        source: { installUrl: 'https://github.com/a/b/tree/v1/my skills/s' },
      });
      // Invalid percent encodings fail closed in the URL form too, like file:.
      expect(
        reason('url:https://github.com/a/b/tree/main/skills/a%ZZb/s'),
      ).toBe('source location is not a valid URL encoding');
      expect(reason('url:https://github.com/a/b/tree/v%ZZ1/skills/s')).toBe(
        'source location is not a valid URL encoding',
      );
    })();

    // decodes an encoded path because skills does not decode it
    await (async () => {
      expect(
        parseSkillSource('url:https://github.com/a/b/tree/main/my%20skills/s'),
      ).toEqual({
        ok: true,
        source: {
          repoUrl: 'https://github.com/a/b',
          ref: 'main',
          installUrl: 'https://github.com/a/b/tree/main/my skills/s',
        },
      });
    })();

    // reports a reason for locations that cannot be installed
    await (async () => {
      const reason = (value: string | undefined) => {
        const result = parseSkillSource(value);
        if (result.ok) throw new Error('expected failure');
        return result.reason;
      };
      expect(reason(undefined)).toMatch(/backstage\.io\/source-location/);
      expect(reason('https://github.com/a/b/tree/main/x')).toMatch(/"url:"/);
      expect(reason('url:not a url')).toMatch(/valid URL/);
      expect(reason('url:ssh://git@github.com/a/b/tree/main/x')).toMatch(
        /https/,
      );
      expect(reason('url:http://github.com/a/b/tree/main/x')).toBe(
        'source location must be an https URL',
      );
      expect(reason('url:https://github.com/a/b')).toMatch(/tree URL/);
      expect(reason('url:https://github.com/a/b/tree/main')).toMatch(
        /repository root/,
      );
      expect(reason('url:https://github.com/a/b/tree/main/s/SKILL.md')).toMatch(
        /file.*directory/,
      );
      // skills cannot parse a ref that contains "/" from a tree URL.
      expect(
        reason('url:https://github.com/a/b/tree/feature%2Fx/skills/s'),
      ).toMatch(/contains "\/"/);
      // skills encodes the ref and path again on Enterprise hosts, so a space
      // would end up doubly encoded. github.com is not affected.
      expect(
        reason('url:https://github.acme.com/o/r/tree/v1/my%20skills/s'),
      ).toMatch(/needs?.*URL encoding|need URL encoding/);
      expect(
        parseSkillSource('url:https://github.com/o/r/tree/v1/my%20skills/s').ok,
      ).toBe(true);
      // skills only honors GH_HOST as a bare hostname.
      expect(
        reason('url:https://github.acme.com:8443/o/r/tree/main/s'),
      ).toMatch(/port/);
      // Without the GitLab "/-/" form, skills only understands owner/repo.
      expect(
        reason('url:https://gitlab.acme.com/g/sub/repo/tree/main/skills/s'),
      ).toMatch(/owner\/repo/);
      expect(reason('url:https://github.com/a/b/c/tree/main/skills/s')).toMatch(
        /owner\/repo/,
      );
      // skills treats "#" as a ref or skill filter and does not handle "?" or "\".
      expect(
        reason('url:https://github.com/a/b/tree/main%23x/skills/s'),
      ).toMatch(/"#"/);
      expect(
        reason('url:https://github.com/a/b/tree/main/skills%23s/s'),
      ).toMatch(/"#"/);
      expect(
        reason('url:https://github.com/a/b/tree/main/skills/s%3Fq'),
      ).toMatch(/"\?"/);
      expect(reason('url:https://github.com/a/b/tree/main/skills%5Cs')).toMatch(
        /segment "skills\\\\s"/,
      );
    })();
  });
});

describe('parseSkillSource with file: locations', () => {
  let dir: string;
  let real: string;
  const allow = { allowFileSources: true };
  const reason = (
    location: string,
    options: ParseSkillSourceOptions = allow,
  ) => {
    const result = parseSkillSource(location, options);
    if (result.ok) throw new Error('expected a failure');
    return result.reason;
  };

  const beforeEachHook1 = () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-file-source-'));
    real = fs.realpathSync(dir);
    fs.mkdirSync(path.join(dir, 'skill'));
    fs.writeFileSync(path.join(dir, 'skill', 'SKILL.md'), '# skill');
    fs.mkdirSync(path.join(dir, 'empty'));
    fs.writeFileSync(path.join(dir, 'file.txt'), 'x');
    fs.symlinkSync(path.join(dir, 'skill'), path.join(dir, 'link'));
  };
  beforeEach(beforeEachHook1);
  const afterEachHook2 = () => {
    fs.rmSync(dir, { recursive: true, force: true });
  };
  afterEach(afterEachHook2);

  it('is skipped unless file sources are allowed; accepts absolute directories with SKILL.md, resolving symlinks to the real path; decodes percent-encoded paths the same way in both forms; reports unreadable and unstat-able paths without throwing; explains why a local source cannot be used', async () => {
    // is skipped unless file sources are allowed
    await (async () => {
      const location = `file:${dir}/skill`;
      expect(reason(location, {})).toBe(
        'file sources are disabled; pass --allow-file-sources',
      );
      expect(reason(location, { allowFileSources: false })).toMatch(
        /--allow-file-sources/,
      );
    })();

    await afterEachHook2();
    await beforeEachHook1();
    // accepts absolute directories with SKILL.md, resolving symlinks to the real path
    await (async () => {
      const expected = {
        ok: true,
        source: {
          repoUrl: path.join(real, 'skill'),
          ref: '',
          installUrl: path.join(real, 'skill'),
          localPath: path.join(real, 'skill'),
        },
      };
      expect(parseSkillSource(`file:${dir}/skill`, allow)).toEqual(expected);
      expect(parseSkillSource(`file:${dir}/skill/`, allow)).toEqual(expected);
      expect(parseSkillSource(`file://${dir}/skill`, allow)).toEqual(expected);
      expect(parseSkillSource(`file:${dir}/link`, allow)).toEqual(expected);
    })();

    await afterEachHook2();
    await beforeEachHook1();
    // decodes percent-encoded paths the same way in both forms
    await (async () => {
      fs.mkdirSync(path.join(dir, 'a b'));
      fs.writeFileSync(path.join(dir, 'a b', 'SKILL.md'), '# skill');
      const expected = path.join(real, 'a b');
      for (const location of [`file:${dir}/a%20b`, `file://${dir}/a%20b`]) {
        expect(parseSkillSource(location, allow)).toMatchObject({
          ok: true,
          source: { localPath: expected },
        });
      }
      expect(reason(`file:${dir}/a%ZZb`)).toMatch(/not a valid/);
    })();

    await afterEachHook2();
    await beforeEachHook1();
    // reports unreadable and unstat-able paths without throwing
    await (async () => {
      const probe = {
        realpath: () => {
          throw new Error('EACCES: permission denied');
        },
        isDirectory: () => true,
        hasSkillMd: () => true,
      };
      expect(reason('file:/x', { allowFileSources: true, probe })).toBe(
        'the path /x cannot be read: EACCES: permission denied',
      );
      const statFails = {
        realpath: (p: string) => p,
        isDirectory: () => false,
        hasSkillMd: () => true,
      };
      expect(
        reason('file:/x', {
          allowFileSources: true,
          probe: statFails,
        }),
      ).toBe('/x is not a directory');
    })();

    await afterEachHook2();
    await beforeEachHook1();
    // explains why a local source cannot be used
    await (async () => {
      expect(reason('file:skills/a')).toBe(
        'file sources must be absolute paths',
      );
      expect(reason('file:')).toBe('file sources must be absolute paths');
      expect(reason(`file:${dir}/missing`)).toBe(
        `the directory ${path.join(dir, 'missing')} does not exist`,
      );
      expect(reason(`file:${dir}/file.txt`)).toBe(
        `${path.join(real, 'file.txt')} is not a directory`,
      );
      expect(reason(`file:${dir}/empty`)).toBe(
        `${path.join(real, 'empty')} does not contain SKILL.md directly`,
      );
      // a directory named SKILL.md is not a skill document
      fs.mkdirSync(path.join(dir, 'dirmd', 'SKILL.md'), { recursive: true });
      expect(reason(`file:${dir}/dirmd`)).toBe(
        `${path.join(real, 'dirmd')} does not contain SKILL.md directly`,
      );
      expect(reason('file://host/share/skill')).toBe(
        'file URLs with a host are not supported',
      );
    })();
  });
});
