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
  installedSkillName,
  isSkillInstalled,
  readSkillsLock,
  sanitizeSkillName,
  skillPresence,
} from './skillsLock';

describe('skills lock', () => {
  it('matches the pinned installer when truncation leaves punctuation', () => {
    const prefix = 'a'.repeat(254);
    expect(sanitizeSkillName(`${prefix}-tail`)).toBe(`${prefix}-`);
    expect(sanitizeSkillName(`${prefix}.tail`)).toBe(`${prefix}.`);
  });

  const lock = {
    version: 1,
    skills: {
      a: {
        source: 'anthropics/skills',
        ref: 'main',
        sourceType: 'github',
        skillPath: 'skills/a/SKILL.md',
      },
      b: {
        source: 'https://ghe.example.com/acme/skills',
        ref: 'v1',
        sourceType: 'github',
        skillPath: 'x/b/SKILL.md',
      },
      c: {
        source: 'https://gitlab.com/g/s/r',
        sourceUrl: 'https://gitlab.com/g/s/r.git',
        ref: 'main',
        sourceType: 'gitlab',
        skillPath: 'skills/c/SKILL.md',
      },
    },
  };

  it('matches install URLs against the recorded source, ref and skill path, also on Enterprise hosts', async () => {
    // matches install URLs against recorded source, ref and skill path
    await (async () => {
      const present = () => true;
      const url = (u: string) => isSkillInstalled(lock, u, present, '/');
      expect(
        url('https://github.com/anthropics/skills/tree/main/skills/a'),
      ).toBe(true);
      expect(
        url('https://github.com/Anthropics/Skills/tree/main/skills/a'),
      ).toBe(true);
      expect(url('https://ghe.example.com/acme/skills/tree/v1/x/b')).toBe(true);
      expect(url('https://gitlab.com/g/s/r/-/tree/main/skills/c')).toBe(true);
      // a GitLab shorthand without its URL does not match a GitHub source
      const ambiguous = {
        version: 1,
        skills: {
          a: {
            source: 'anthropics/skills',
            ref: 'main',
            sourceType: 'gitlab',
            skillPath: 'skills/a/SKILL.md',
          },
        },
      };
      expect(
        isSkillInstalled(
          ambiguous,
          'https://github.com/anthropics/skills/tree/main/skills/a',
          present,
          '/',
        ),
      ).toBe(false);

      expect(
        url('https://github.com/anthropics/skills/tree/dev/skills/a'),
      ).toBe(false);
      expect(
        url('https://github.com/anthropics/skills/tree/main/skills/z'),
      ).toBe(false);
      expect(url('https://github.com/other/skills/tree/main/skills/a')).toBe(
        false,
      );
      expect(url('https://ghe.example.com/acme/skills/tree/v1/x/a')).toBe(
        false,
      );
      expect(url('not a url')).toBe(false);
      // A dot segment moves the URL to another directory, which the lock
      // never records, so the skill is installed again.
      expect(
        url('https://github.com/anthropics/skills/tree/main/skills/../a'),
      ).toBe(false);
      expect(
        isSkillInstalled(
          undefined,
          'https://github.com/a/b/tree/m/s',
          present,
          '/',
        ),
      ).toBe(false);
    })();

    // reads an SCP-style SSH source as the same repository as its HTTPS URL
    await (async () => {
      const sshLock = {
        version: 1,
        skills: {
          a: {
            source: 'git@github.com:acme/skills.git',
            ref: 'main',
            sourceType: 'git',
            skillPath: 'skills/a/SKILL.md',
          },
        },
      };
      expect(
        installedSkillName(
          sshLock,
          'https://github.com/acme/skills/tree/main/skills/a',
          () => true,
          '/',
        ),
      ).toBe('a');
    })();

    // reads a GitHub Enterprise URL with a "/-/tree/" path by its GH_HOST
    await (async () => {
      const gheLock = {
        version: 1,
        skills: {
          'Skill D': {
            source: 'https://ghe.example.com/acme/skills',
            ref: 'v1',
            sourceType: 'git',
            skillPath: 'x/-/tree/y/SKILL.md',
          },
        },
      };
      const installUrl =
        'https://ghe.example.com/acme/skills/tree/v1/x/-/tree/y';
      expect(
        installedSkillName(
          gheLock,
          installUrl,
          () => true,
          '/',
          'ghe.example.com',
        ),
      ).toBe('Skill D');
      // Without GH_HOST, the URL is read as the GitLab URL it would be then.
      expect(
        installedSkillName(gheLock, installUrl, () => true, '/'),
      ).toBeUndefined();
      expect(
        installedSkillName(
          gheLock,
          installUrl,
          () => false,
          '/',
          'ghe.example.com',
        ),
      ).toBeUndefined();
    })();

    // tells the repository from a tree marker and tolerates repos named tree
    await (async () => {
      const treeLock = {
        version: 1,
        skills: {
          a: {
            source: 'acme/tree',
            ref: 'tree',
            sourceType: 'github',
            skillPath: 'main/skills/a/SKILL.md',
          },
          b: {
            source: 'https://gitlab.com/group/sub/tree/repo',
            ref: 'main',
            sourceType: 'gitlab',
            skillPath: 'skills/b/SKILL.md',
          },
          c: {
            source: 'acme/skills',
            ref: 'main',
            sourceType: 'github',
            skillPath: 'x/-/tree/y/SKILL.md',
          },
        },
      };
      const url = (u: string) => isSkillInstalled(treeLock, u, () => true, '/');
      expect(url('https://github.com/acme/tree/tree/tree/main/skills/a')).toBe(
        true,
      );
      expect(
        url('https://gitlab.com/group/sub/tree/repo/-/tree/main/skills/b'),
      ).toBe(true);
      expect(url('https://github.com/acme/skills/tree/main/x/-/tree/y')).toBe(
        true,
      );
      expect(url('https://github.com/acme/tree/tree/main/skills/b')).toBe(
        false,
      );
    })();

    // matches skill paths as they are written in the install URL
    await (async () => {
      const encodedLock = {
        version: 1,
        skills: {
          spaced: {
            source: 'acme/skills',
            ref: 'main',
            sourceType: 'github',
            skillPath: 'my skills/s/SKILL.md',
          },
          percent: {
            source: 'acme/skills',
            ref: 'main',
            sourceType: 'github',
            skillPath: 'a%20b/SKILL.md',
          },
        },
      };
      const url = (u: string) =>
        isSkillInstalled(encodedLock, u, () => true, '/');
      const base = 'https://github.com/acme/skills/tree/main';
      expect(url(`${base}/my skills/s`)).toBe(true);
      expect(url(`${base}/my%20skills/s`)).toBe(false);
      expect(url(`${base}/a%20b`)).toBe(true);
      expect(url(`${base}/a b`)).toBe(false);
      expect(url(`${base}/my skills/s/?x=1#y`)).toBe(true);
    })();
  });

  it('reports corrupt locks but not missing locks', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-lock-warning-'));
    try {
      // A missing lock file is normal, such as after a fresh clone.
      expect(readSkillsLock(dir)).toEqual({});
      // A file that is not valid JSON.
      fs.writeFileSync(path.join(dir, 'skills-lock.json'), '{bad');
      expect(readSkillsLock(dir)).toEqual({
        warning:
          'Invalid skills-lock.json; treating all skills as not installed.',
      });
      // Valid JSON that is not a lock file.
      fs.writeFileSync(
        path.join(dir, 'skills-lock.json'),
        JSON.stringify({ version: 1, skills: 42 }),
      );
      expect(readSkillsLock(dir)).toEqual({
        warning:
          'Invalid skills-lock.json; treating all skills as not installed.',
      });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reads the lock file, leaving out malformed entries and files', async () => {
    // leaves out lock entries and fields that are not in the expected format
    await (async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-lock-format-'));
      try {
        const write = (value: unknown) =>
          fs.writeFileSync(
            path.join(dir, 'skills-lock.json'),
            JSON.stringify(value),
          );
        write({
          version: 1,
          skills: {
            a: null,
            b: [],
            c: { source: 'acme/skills', ref: 1, skillPath: { x: 1 } },
            d: lock.skills.a,
          },
        });
        const read = readSkillsLock(dir);
        expect(read).toEqual({
          lock: {
            version: 1,
            skills: { c: { source: 'acme/skills' }, d: lock.skills.a },
          },
        });
        expect(
          isSkillInstalled(
            read.lock,
            'https://github.com/acme/skills/tree/main/skills/c',
            () => true,
            dir,
          ),
        ).toBe(false);
        write({ version: 1, skills: [] });
        expect(readSkillsLock(dir)).toEqual({
          warning:
            'Invalid skills-lock.json; treating all skills as not installed.',
        });
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    })();

    // reads the lock file, treating missing or malformed files as empty
    await (async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-lock-'));
      try {
        expect(readSkillsLock(dir)).toEqual({});
        fs.writeFileSync(path.join(dir, 'skills-lock.json'), '{oops');
        expect(readSkillsLock(dir)).toEqual({
          warning:
            'Invalid skills-lock.json; treating all skills as not installed.',
        });
        fs.writeFileSync(path.join(dir, 'skills-lock.json'), '{"version":1}');
        expect(readSkillsLock(dir)).toEqual({
          warning:
            'Invalid skills-lock.json; treating all skills as not installed.',
        });
        // A lock without a version, or from before version 1, is empty.
        for (const version of ['', '"version":0,', '"version":"1",']) {
          fs.writeFileSync(
            path.join(dir, 'skills-lock.json'),
            `{${version}"skills":{"a":{"source":"x"}}}`,
          );
          expect(readSkillsLock(dir)).toEqual({});
        }
        fs.writeFileSync(
          path.join(dir, 'skills-lock.json'),
          JSON.stringify(lock),
        );
        expect(readSkillsLock(dir)).toEqual({ lock });
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    })();
  });

  it('finds the installed folder, requires a readable SKILL.md for every agent, and matches local sources', async () => {
    // looks for the directory name that skills installs a skill under
    await (async () => {
      const named = {
        version: 1,
        skills: {
          'Frontend Design': {
            source: 'acme/skills',
            ref: 'main',
            sourceType: 'github',
            skillPath: 'skills/fd/SKILL.md',
          },
        },
      };
      const present = jest.fn().mockReturnValue(true);
      expect(
        isSkillInstalled(
          named,
          'https://github.com/acme/skills/tree/main/skills/fd',
          present,
          '/',
        ),
      ).toBe(true);
      expect(present).toHaveBeenCalledWith('frontend-design');
    })();

    // requires a readable SKILL.md in the skill folder for every target agent
    await (async () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-lock-dirs-'));
      try {
        const u = 'https://github.com/anthropics/skills/tree/main/skills/a';
        const install = (agentDir: string) => {
          const skillDir = path.join(dir, agentDir, 'skills', 'a');
          fs.mkdirSync(skillDir, { recursive: true });
          fs.writeFileSync(
            path.join(skillDir, 'SKILL.md'),
            '---\nname: a\n---\n',
          );
        };
        const installed = (agents: string[]) =>
          isSkillInstalled(lock, u, skillPresence(dir, agents), dir);

        // A lock file without skills on disk, such as after a fresh clone.
        expect(installed(['claude-code'])).toBe(false);

        install('.agents');
        // Installed for another agent only.
        expect(installed(['claude-code'])).toBe(false);
        expect(installed(['codex'])).toBe(true);

        // A folder without a SKILL.md, or with a SKILL.md that is a directory,
        // is not an install.
        fs.mkdirSync(path.join(dir, '.claude', 'skills', 'a'), {
          recursive: true,
        });
        expect(installed(['claude-code'])).toBe(false);
        fs.mkdirSync(path.join(dir, '.claude', 'skills', 'a', 'SKILL.md'));
        expect(installed(['claude-code'])).toBe(false);
        fs.rmSync(path.join(dir, '.claude', 'skills', 'a', 'SKILL.md'), {
          recursive: true,
        });

        install('.claude');
        expect(installed(['claude-code'])).toBe(true);
        expect(installed(['claude-code', 'codex'])).toBe(true);
        expect(installed(['claude-code', 'codex', 'cursor'])).toBe(true);

        // The shared directory does not prove an install for agents that have
        // their own directory, and unknown agents are never installed.
        expect(installed(['continue'])).toBe(false);
        expect(installed(['windsurf'])).toBe(false);
        expect(installed(['codex', 'windsurf'])).toBe(false);
        expect(installed(['no-such-agent'])).toBe(false);
        install('.continue');
        expect(installed(['continue'])).toBe(true);
        expect(installed(['continue', 'windsurf'])).toBe(false);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    })();

    // matches local sources by their real path relative to the lock file
    await (async () => {
      const dir = fs.realpathSync(
        fs.mkdtempSync(path.join(os.tmpdir(), 'ai-lock-local-')),
      );
      try {
        fs.mkdirSync(path.join(dir, 'repo'));
        fs.mkdirSync(path.join(dir, 'src', 'my-skill'), { recursive: true });
        const localLock = {
          version: 1,
          skills: {
            'my-skill': { source: '../src/my-skill', sourceType: 'local' },
          },
        };
        const installed = (source: string) =>
          isSkillInstalled(
            localLock,
            source,
            () => true,
            path.join(dir, 'repo'),
          );
        expect(installed(path.join(dir, 'src', 'my-skill'))).toBe(true);
        expect(installed(path.join(dir, 'src', 'other'))).toBe(false);
        const namedLock = {
          version: 1,
          skills: {
            'My Skill': { source: '../src/my-skill', sourceType: 'local' },
          },
        };
        const seen: string[] = [];
        isSkillInstalled(
          namedLock,
          path.join(dir, 'src', 'my-skill'),
          name => {
            seen.push(name);
            return true;
          },
          path.join(dir, 'repo'),
        );
        expect(seen).toEqual(['my-skill']);
        expect(
          isSkillInstalled(
            localLock,
            path.join(dir, 'src', 'my-skill'),
            () => false,
            path.join(dir, 'repo'),
          ),
        ).toBe(false);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    })();
  });
});
