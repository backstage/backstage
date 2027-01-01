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
import * as tar from 'tar';
import { createTarArchive } from './createTarArchive';

describe('createTarArchive', () => {
  const mockDir = createMockDirectory();

  beforeEach(() => {
    mockDir.setContent({ src: { 'a.txt': 'a', 'b/package.json': '{}' } });
  });

  it('should create an archive with the given files', async () => {
    const file = mockDir.resolve('out.tgz');
    await createTarArchive(
      { file, cwd: mockDir.resolve('src'), gzip: true, portable: true },
      ['a.txt', 'b/package.json'],
    );

    const paths = new Array<string>();
    await tar.list({ file, onEntry: entry => void paths.push(entry.path) });
    expect(paths).toEqual(['a.txt', 'b/package.json']);
  });

  it('should fail if a file is missing', async () => {
    await expect(
      createTarArchive(
        { file: mockDir.resolve('out.tgz'), cwd: mockDir.resolve('src') },
        ['a.txt', 'missing/package.json'],
      ),
    ).rejects.toThrow(/ENOENT/);
  });

  it('should fail if a file cannot be read', async () => {
    if (process.getuid?.() === 0) {
      return; // root can read any file
    }
    await fs.chmod(mockDir.resolve('src/a.txt'), 0o000);

    await expect(
      createTarArchive(
        { file: mockDir.resolve('out.tgz'), cwd: mockDir.resolve('src') },
        ['a.txt'],
      ),
    ).rejects.toThrow(/EACCES/);
  });
});
