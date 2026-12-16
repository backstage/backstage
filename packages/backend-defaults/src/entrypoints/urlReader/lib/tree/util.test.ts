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

import { createMockDirectory } from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import net from 'node:net';
import { Readable } from 'node:stream';
import { TarArchiveResponse } from './TarArchiveResponse';
import { packDirectory } from './util';

// A socket file can't be archived, and should be left out without failing
async function createSocket(path: string) {
  const server = net.createServer();
  await new Promise<void>(resolve => server.listen(path, resolve));
  return () => new Promise<void>(resolve => server.close(() => resolve()));
}

describe('packDirectory', () => {
  const sourceDir = createMockDirectory();

  it('should pack the contents of a directory', async () => {
    sourceDir.setContent({ 'a.txt': 'a', 'sub/b.txt': 'b' });

    const archive = await packDirectory(sourceDir.path);

    const files = await new TarArchiveResponse(
      Readable.from(archive),
      '',
      sourceDir.path,
      'etag',
      undefined,
      false,
    ).files();
    expect(files.map(f => f.path).sort()).toEqual(['a.txt', 'sub/b.txt']);
  });

  it('should fail for a directory that does not exist', async () => {
    await expect(packDirectory(sourceDir.resolve('missing'))).rejects.toThrow(
      /ENOENT/,
    );
  });

  it('should leave out files that cannot be archived', async () => {
    sourceDir.setContent({ 'a.txt': 'a' });
    const closeSocket = await createSocket(sourceDir.resolve('server.sock'));

    let archive: Buffer;
    try {
      archive = await packDirectory(sourceDir.path);
    } finally {
      await closeSocket();
    }

    const files = await new TarArchiveResponse(
      Readable.from(archive),
      '',
      sourceDir.path,
      'etag',
      undefined,
      false,
    ).files();
    expect(files.map(f => f.path)).toEqual(['a.txt']);
  });

  it('should fail for a file that cannot be read', async () => {
    if (process.getuid?.() === 0) {
      return; // root can read any file
    }
    sourceDir.setContent({ 'secret.txt': 's' });
    await fs.chmod(sourceDir.resolve('secret.txt'), 0o000);

    await expect(packDirectory(sourceDir.path)).rejects.toThrow(/EACCES/);
  });
});
