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
import { loadHostKindResolver } from './integrationHosts';

describe('loadHostKindResolver', () => {
  let dir: string;
  const originalGhHost = process.env.GH_HOST;

  const beforeEachHook1 = () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-integrations-'));
    delete process.env.GH_HOST;
  };
  beforeEach(beforeEachHook1);
  const afterEachHook2 = () => {
    fs.rmSync(dir, { recursive: true, force: true });
    if (originalGhHost === undefined) delete process.env.GH_HOST;
    else process.env.GH_HOST = originalGhHost;
  };
  afterEach(afterEachHook2);

  it('knows the hosts of the GitHub and GitLab integrations, GH_HOST and the public hosts; works without config files, and says why when they cannot be read', async () => {
    // knows the hosts of the GitHub and GitLab integrations, GH_HOST and the public hosts
    await (async () => {
      fs.writeFileSync(
        path.join(dir, 'app-config.yaml'),
        [
          'integrations:',
          '  github:',
          '    - host: ghe.acme.com',
          '    - host: both.acme.com',
          '  gitlab:',
          '    - host: gitlab.acme.com',
        ].join('\n'),
      );
      fs.writeFileSync(
        path.join(dir, 'app-config.local.yaml'),
        'integrations:\n  gitlab:\n    - host: local.acme.com\n    - host: both.acme.com\n',
      );
      process.env.GH_HOST = 'env.acme.com';

      const { hostKind, note } = await loadHostKindResolver(dir);

      expect(note).toBeUndefined();
      expect(hostKind('github.com')).toBe('github');
      expect(hostKind('gitlab.com')).toBe('gitlab');
      expect(hostKind('ghe.acme.com')).toBe('github');
      expect(hostKind('env.acme.com')).toBe('github');
      // The list in the local file replaces the one in the main file, like for
      // the app itself.
      expect(hostKind('gitlab.acme.com')).toBeUndefined();
      expect(hostKind('local.acme.com')).toBe('gitlab');
      expect(hostKind('both.acme.com')).toBeUndefined();
      expect(hostKind('other.acme.com')).toBeUndefined();
    })();

    await afterEachHook2();
    await beforeEachHook1();
    // works without config files, and says why when they cannot be read
    await (async () => {
      const empty = await loadHostKindResolver(dir);
      expect(empty.note).toBeUndefined();
      expect(empty.hostKind('github.com')).toBe('github');
      expect(empty.hostKind('ghe.acme.com')).toBeUndefined();

      fs.writeFileSync(
        path.join(dir, 'app-config.yaml'),
        'integrations: [oops',
      );
      const invalid = await loadHostKindResolver(dir);
      expect(invalid.note).toContain('could not be read');
      expect(invalid.hostKind('gitlab.com')).toBe('gitlab');

      fs.writeFileSync(
        path.join(dir, 'app-config.yaml'),
        'integrations:\n  github: not-a-list\n',
      );
      const wrongShape = await loadHostKindResolver(dir);
      expect(wrongShape.note).toContain('integrations');
      expect(wrongShape.hostKind('github.com')).toBe('github');
    })();
  });
});
