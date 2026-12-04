/*
 * Copyright 2021 The Backstage Authors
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

import { serializeWorkspace, restoreWorkspace } from './serializer';
import { createMockDirectory } from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import net from 'node:net';

// A socket file can't be archived, and should be left out without failing
async function createSocket(path: string) {
  const server = net.createServer();
  await new Promise<void>(resolve => server.listen(path, resolve));
  return () => new Promise<void>(resolve => server.close(() => resolve()));
}

describe('serializer', () => {
  const workspaceDir = createMockDirectory({
    content: {
      'app-config.yaml': `
            app:
              title: Example App
              sessionKey:
                $file: secrets/session-key.txt
              escaped: \$\${Escaped}
          `,
      'app-config2.yaml': `
            app:
              title: Example App 2
              sessionKey:
                $file: secrets/session-key.txt
              escaped: \$\${Escaped}
          `,
      'app-config.development.yaml': `
            app:
              sessionKey: development-key
            backend:
              $include: ./included.yaml
            other:
              $include: secrets/included.yaml
          `,
      'secrets/session-key.txt': 'abc123',
      'secrets/included.yaml': `
            secret:
              $file: session-key.txt
          `,
      'included.yaml': `
            foo:
              bar: token \${MY_SECRET}
          `,
      'app-config.substitute.yaml': `
            app:
              someConfig:
                $include: \${SUBSTITUTE_ME}.yaml
              noSubstitute:
                $file: \$\${ESCAPE_ME}.txt
          `,
      'substituted.yaml': `
            secret:
              $file: secrets/\${SUBSTITUTE_ME}.txt
          `,
      'secrets/substituted.txt': '123abc',
      '${ESCAPE_ME}.txt': 'notSubstituted',
      'empty.yaml': '# just a comment',
    },
  });

  const restoredWorkspaceDir = createMockDirectory();

  it('should be able to archive and restore the workspace', async () => {
    const workspaceBuffer = await serializeWorkspace(workspaceDir);
    await restoreWorkspace({
      path: restoredWorkspaceDir.path,
      buffer: workspaceBuffer.contents,
    });

    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/\$\{ESCAPE_ME\}.txt`),
    ).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/app-config.development.yaml`),
    ).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/app-config.substitute.yaml`),
    ).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/app-config.yaml`),
    ).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/app-config2.yaml`),
    ).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/empty.yaml`),
    ).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/included.yaml`),
    ).toBeTruthy();
    expect(fs.existsSync(`${restoredWorkspaceDir.path}/secrets`)).toBeTruthy();
    expect(
      fs.existsSync(`${restoredWorkspaceDir.path}/substituted.yaml`),
    ).toBeTruthy();

    expect(
      fs.readFileSync(`${restoredWorkspaceDir.path}/substituted.yaml`, 'utf8'),
    ).toEqual(`
            secret:
              $file: secrets/\${SUBSTITUTE_ME}.txt
          `);
  });

  it('should keep file modes, links, empty directories and binary content', async () => {
    const sourceDir = createMockDirectory();
    const targetDir = createMockDirectory();
    const binary = Buffer.alloc(200_000);
    for (let i = 0; i < binary.length; i++) {
      binary[i] = (i * 7919) % 256;
    }
    sourceDir.setContent({
      'run.sh': '#!/bin/sh\necho hi\n',
      'data.bin': binary,
      'nested/deeper/file.txt': 'nested',
      empty: {},
    });
    await fs.chmod(sourceDir.resolve('run.sh'), 0o755);
    await fs.symlink('nested/deeper/file.txt', sourceDir.resolve('link'));

    const { contents } = await serializeWorkspace({ path: sourceDir.path });
    await restoreWorkspace({ path: targetDir.path, buffer: contents });

    expect((await fs.stat(targetDir.resolve('run.sh'))).mode & 0o777).toBe(
      0o755,
    );
    await expect(fs.readFile(targetDir.resolve('data.bin'))).resolves.toEqual(
      binary,
    );
    await expect(
      fs.readFile(targetDir.resolve('nested/deeper/file.txt'), 'utf8'),
    ).resolves.toBe('nested');
    await expect(fs.readdir(targetDir.resolve('empty'))).resolves.toEqual([]);
    await expect(fs.readlink(targetDir.resolve('link'))).resolves.toBe(
      'nested/deeper/file.txt',
    );
  });

  it('should do nothing without a buffer', async () => {
    const targetDir = createMockDirectory();
    await restoreWorkspace({ path: targetDir.path });
    await expect(fs.readdir(targetDir.path)).resolves.toEqual([]);
  });

  it('should fail for a workspace that does not exist', async () => {
    const parentDir = createMockDirectory();
    await expect(
      serializeWorkspace({ path: parentDir.resolve('missing') }),
    ).rejects.toThrow(/ENOENT/);
  });

  it('should leave out files that cannot be archived', async () => {
    const sourceDir = createMockDirectory({ content: { 'a.txt': 'a' } });
    const targetDir = createMockDirectory();
    const closeSocket = await createSocket(sourceDir.resolve('server.sock'));

    try {
      const { contents } = await serializeWorkspace({ path: sourceDir.path });
      await restoreWorkspace({ path: targetDir.path, buffer: contents });
    } finally {
      await closeSocket();
    }

    await expect(fs.readdir(targetDir.path)).resolves.toEqual(['a.txt']);
  });

  it('should fail for a file that cannot be read', async () => {
    if (process.getuid?.() === 0) {
      return; // root can read any file
    }
    const sourceDir = createMockDirectory({ content: { 'secret.txt': 's' } });
    await fs.chmod(sourceDir.resolve('secret.txt'), 0o000);

    await expect(serializeWorkspace({ path: sourceDir.path })).rejects.toThrow(
      /EACCES/,
    );
  });

  it('should fail to restore into a directory that does not exist', async () => {
    const parentDir = createMockDirectory();
    const { contents } = await serializeWorkspace({ path: workspaceDir.path });

    await expect(
      restoreWorkspace({
        path: parentDir.resolve('missing'),
        buffer: contents,
      }),
    ).rejects.toThrow();
  });
});
