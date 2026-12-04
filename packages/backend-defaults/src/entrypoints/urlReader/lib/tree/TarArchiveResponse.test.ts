/*
 * Copyright 2020 The Backstage Authors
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

import fs from 'fs-extra';
import { resolve as resolvePath, join as joinPath } from 'node:path';
import { TarArchiveResponse } from './TarArchiveResponse';
import { createMockDirectory } from '@backstage/backend-test-utils';
import * as tar from 'tar';
import os from 'node:os';
import { Readable } from 'node:stream';
import { gzipSync } from 'node:zlib';

type RawTarEntry = {
  path: string;
  type: 'file' | 'dir' | 'symlink' | 'hardlink';
  linkpath?: string;
  body?: string;
};

// Writes a ustar archive by hand, so that tests can use entries that no
// file system or tar implementation would produce, such as links that point
// out of the archive.
function createRawTar(entries: RawTarEntry[]): Buffer {
  const typeFlags = { file: '0', hardlink: '1', symlink: '2', dir: '5' };
  const blocks: Buffer[] = [];
  for (const entry of entries) {
    const body = Buffer.from(entry.body ?? '');
    const header = Buffer.alloc(512);
    const write = (value: string, offset: number, length: number) =>
      header.write(value, offset, length, 'utf8');
    const octal = (value: number, length: number) =>
      value.toString(8).padStart(length - 1, '0');
    write(entry.path, 0, 100);
    write(octal(entry.type === 'dir' ? 0o755 : 0o644, 8), 100, 8);
    write(octal(0, 8), 108, 8);
    write(octal(0, 8), 116, 8);
    write(octal(body.length, 12), 124, 12);
    write(octal(0, 12), 136, 12);
    write(' '.repeat(8), 148, 8);
    write(typeFlags[entry.type], 156, 1);
    write(entry.linkpath ?? '', 157, 100);
    write('ustar', 257, 6);
    write('00', 263, 2);
    let checksum = 0;
    for (const byte of header) {
      checksum += byte;
    }
    write(`${octal(checksum, 7)}\0 `, 148, 8);
    blocks.push(header, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
}

async function listEntryPaths(stream: NodeJS.ReadableStream) {
  const paths = new Array<string>();
  const res = new TarArchiveResponse(
    stream as Readable,
    '',
    os.tmpdir(),
    'etag',
    undefined,
    false,
  );
  for (const file of await res.files()) {
    paths.push(file.path);
  }
  return paths.sort();
}

const archiveData = fs.readFileSync(
  resolvePath(__filename, '../../__fixtures__/mock-main.tar.gz'),
);

describe('TarArchiveResponse', () => {
  const sourceDir = createMockDirectory();
  const targetDir = createMockDirectory();

  beforeAll(() => {
    sourceDir.setContent({ 'test-archive.tar.gz': archiveData });
  });
  beforeEach(() => {
    targetDir.clear();
  });

  it('should read files', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(stream, '', targetDir.path, 'etag');
    const files = await res.files();

    expect(files).toEqual([
      {
        path: 'mkdocs.yml',
        content: expect.any(Function),
        lastModifiedAt: undefined,
      },
      {
        path: 'docs/index.md',
        content: expect.any(Function),
        lastModifiedAt: undefined,
      },
    ]);
    const contents = await Promise.all(files.map(f => f.content()));
    expect(contents.map(c => c.toString('utf8').trim())).toEqual([
      'site_name: Test',
      '# Test',
    ]);
  });

  it('should read files with filter', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(
      stream,
      '',
      targetDir.path,
      'etag',
      path => path.endsWith('.yml'),
    );
    const files = await res.files();

    expect(files).toEqual([
      {
        path: 'mkdocs.yml',
        content: expect.any(Function),
        lastModifiedAt: undefined,
      },
    ]);
    const content = await files[0].content();
    expect(content.toString('utf8').trim()).toEqual('site_name: Test');
  });

  it('should read as archive and files', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(stream, '', targetDir.path, 'etag');
    const buffer = await res.archive();

    await expect(res.archive()).rejects.toThrow(
      'Response has already been read',
    );

    const res2 = new TarArchiveResponse(buffer, '', targetDir.path, 'etag');
    const files = await res2.files();

    expect(files).toEqual([
      {
        path: 'mkdocs.yml',
        content: expect.any(Function),
        lastModifiedAt: undefined,
      },
      {
        path: 'docs/index.md',
        content: expect.any(Function),
        lastModifiedAt: undefined,
      },
    ]);
    const contents = await Promise.all(files.map(f => f.content()));
    expect(contents.map(c => c.toString('utf8').trim())).toEqual([
      'site_name: Test',
      '# Test',
    ]);
  });

  it('should extract entire archive into directory', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(stream, '', targetDir.path, 'etag');
    const dir = await res.dir();
    await expect(
      fs.readFile(resolvePath(dir, 'mkdocs.yml'), 'utf8'),
    ).resolves.toBe('site_name: Test\n');
    await expect(
      fs.readFile(resolvePath(dir, 'docs/index.md'), 'utf8'),
    ).resolves.toBe('# Test\n');
  });

  it('should extract archive into directory with a subpath', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(stream, 'docs', targetDir.path, 'etag');
    const dir = await res.dir();

    expect(targetDir.content({ path: dir })).toEqual({
      'index.md': '# Test\n',
    });
  });

  it('should extract archive into directory with a subpath and filter', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(
      stream,
      '',
      targetDir.path,
      'etag',
      path => path.endsWith('.yml'),
    );

    targetDir.addContent({ sub: {} });
    const dir = await res.dir({ targetDir: targetDir.resolve('sub') });

    expect(dir).toBe(targetDir.resolve('sub'));
    expect(targetDir.content()).toEqual({
      sub: {
        'mkdocs.yml': 'site_name: Test\n',
      },
    });
  });

  it('should clean up temporary directories in place in the case of an error', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(
      stream,
      '',
      targetDir.path,
      'etag',
      () => {
        throw new Error('NOPE');
      },
    );

    targetDir.addContent({ sub: {} });
    const sub = targetDir.resolve('sub');

    const mkdtemp = jest
      .spyOn(fs, 'mkdtemp')
      .mockImplementation(async () => sub);

    await expect(fs.pathExists(sub)).resolves.toBe(true);
    await expect(res.dir()).rejects.toThrow('NOPE');
    await expect(fs.pathExists(sub)).resolves.toBe(false);

    mkdtemp.mockRestore();
  });

  it('should leave directory in place if provided in the case of an error', async () => {
    const stream = fs.createReadStream(
      sourceDir.resolve('test-archive.tar.gz'),
    );

    const res = new TarArchiveResponse(
      stream,
      '',
      targetDir.path,
      'etag',
      () => {
        throw new Error('NOPE');
      },
    );

    targetDir.addContent({ sub: {} });
    const sub = targetDir.resolve('sub');

    await expect(fs.pathExists(sub)).resolves.toBe(true);
    await expect(res.dir({ targetDir: sub })).rejects.toThrow('NOPE');
    await expect(fs.pathExists(sub)).resolves.toBe(true);
  });

  it('should read files and archive with a subpath', async () => {
    const res = new TarArchiveResponse(
      Readable.from(archiveData),
      'docs',
      targetDir.path,
      'etag',
    );
    const files = await res.files();
    expect(files.map(f => f.path)).toEqual(['index.md']);
    await expect(files[0].content()).resolves.toEqual(Buffer.from('# Test\n'));

    const res2 = new TarArchiveResponse(
      Readable.from(archiveData),
      'docs',
      targetDir.path,
      'etag',
    );
    const archive = await res2.archive();
    await expect(listEntryPaths(archive)).resolves.toEqual(['index.md']);
  });

  it('should repack the archive with the same entries', async () => {
    const res = new TarArchiveResponse(
      Readable.from(archiveData),
      '',
      targetDir.path,
      'etag',
    );
    const archive = await res.archive();
    // Without a subpath, the original archive is passed through untouched
    const chunks = new Array<Buffer>();
    for await (const chunk of archive) {
      chunks.push(chunk);
    }
    expect(Buffer.concat(chunks)).toEqual(archiveData);
  });

  it('should read uncompressed archives', async () => {
    const data = createRawTar([
      { path: 'repo/', type: 'dir' },
      { path: 'repo/a.txt', type: 'file', body: 'a' },
      { path: 'repo/sub/b.txt', type: 'file', body: 'b' },
    ]);

    const files = await new TarArchiveResponse(
      Readable.from(data),
      '',
      targetDir.path,
      'etag',
    ).files();
    expect(files.map(f => f.path)).toEqual(['a.txt', 'sub/b.txt']);
    await expect(files[1].content()).resolves.toEqual(Buffer.from('b'));

    const dir = await new TarArchiveResponse(
      Readable.from(data),
      '',
      targetDir.path,
      'etag',
    ).dir();
    await expect(fs.readFile(joinPath(dir, 'sub/b.txt'), 'utf8')).resolves.toBe(
      'b',
    );
  });

  it('should keep the first directory when asked to', async () => {
    const data = gzipSync(
      createRawTar([
        { path: 'a.txt', type: 'file', body: 'a' },
        { path: 'docs/b.txt', type: 'file', body: 'b' },
      ]),
    );

    const files = await new TarArchiveResponse(
      Readable.from(data),
      '',
      targetDir.path,
      'etag',
      undefined,
      false,
    ).files();
    expect(files.map(f => f.path)).toEqual(['a.txt', 'docs/b.txt']);

    const dir = await new TarArchiveResponse(
      Readable.from(data),
      'docs',
      targetDir.path,
      'etag',
      undefined,
      false,
    ).dir();
    await expect(fs.readdir(dir)).resolves.toEqual(['b.txt']);
  });

  it('should pass the size of each file to the filter', async () => {
    const data = createRawTar([
      { path: 'repo/small.txt', type: 'file', body: 'a' },
      { path: 'repo/large.txt', type: 'file', body: 'a'.repeat(2000) },
    ]);
    const sizes = new Array<[string, number]>();
    const filter = (path: string, info: { size: number }) => {
      sizes.push([path, info.size]);
      return info.size < 1000;
    };

    const files = await new TarArchiveResponse(
      Readable.from(data),
      '',
      targetDir.path,
      'etag',
      filter,
    ).files();
    expect(files.map(f => f.path)).toEqual(['small.txt']);

    const dir = await new TarArchiveResponse(
      Readable.from(data),
      '',
      targetDir.path,
      'etag',
      filter,
    ).dir();
    await expect(fs.readdir(dir)).resolves.toEqual(['small.txt']);
    expect(sizes).toEqual([
      ['small.txt', 1],
      ['large.txt', 2000],
      ['small.txt', 1],
      ['large.txt', 2000],
    ]);
  });

  it.each([
    ['a truncated archive', archiveData.subarray(0, archiveData.length / 2)],
    [
      'a corrupt gzip stream',
      Buffer.concat([archiveData.subarray(0, 20), Buffer.alloc(200, 1)]),
    ],
  ])('should reject %s', async (_name, data) => {
    await expect(
      new TarArchiveResponse(
        Readable.from(data),
        '',
        targetDir.path,
        'etag',
      ).files(),
    ).rejects.toThrow();
    await expect(
      new TarArchiveResponse(
        Readable.from(data),
        '',
        targetDir.path,
        'etag',
      ).dir(),
    ).rejects.toThrow();
  });

  it('should reject extracting into a directory that does not exist', async () => {
    await expect(
      new TarArchiveResponse(
        Readable.from(archiveData),
        '',
        targetDir.path,
        'etag',
      ).dir({ targetDir: targetDir.resolve('missing') }),
    ).rejects.toThrow();
  });

  it('should reject when the source stream fails', async () => {
    const failingStream = () =>
      new Readable({
        read() {
          this.push(archiveData.subarray(0, 100));
          this.destroy(new Error('connection reset'));
        },
      });

    await expect(
      new TarArchiveResponse(
        failingStream(),
        '',
        targetDir.path,
        'etag',
      ).files(),
    ).rejects.toThrow('connection reset');
    await expect(
      new TarArchiveResponse(failingStream(), '', targetDir.path, 'etag').dir(),
    ).rejects.toThrow('connection reset');
  });

  describe('symlink handling', () => {
    const tempDir = createMockDirectory();

    it('should not extract symlinks with absolute targets', async () => {
      const archiveSourceDir = tempDir.resolve('source');
      await fs.ensureDir(joinPath(archiveSourceDir, 'repo'));
      await fs.writeFile(
        joinPath(archiveSourceDir, 'repo', 'file.txt'),
        'file content',
      );

      // Create a symlink with an absolute path target
      const absoluteTarget = tempDir.resolve('other.txt');
      await fs.writeFile(absoluteTarget, 'other content');
      await fs.symlink(
        absoluteTarget,
        joinPath(archiveSourceDir, 'repo', 'abs-link'),
      );

      const tarballPath = tempDir.resolve('archive.tar.gz');
      await tar.create(
        { gzip: true, file: tarballPath, cwd: archiveSourceDir },
        ['repo'],
      );

      const stream = fs.createReadStream(tarballPath);
      const res = new TarArchiveResponse(stream, '', targetDir.path, 'etag');

      targetDir.addContent({ out: {} });
      const dir = await res.dir({ targetDir: targetDir.resolve('out') });

      // Regular file should be extracted
      await expect(
        fs.readFile(joinPath(dir, 'file.txt'), 'utf8'),
      ).resolves.toBe('file content');

      // Symlink with absolute target should not be extracted
      await expect(fs.lstat(joinPath(dir, 'abs-link'))).rejects.toThrow(
        'ENOENT',
      );
    });

    it('should not write outside the target directory', async () => {
      const root = tempDir.resolve('escape');
      const outside = joinPath(root, 'outside');
      const target = joinPath(root, 'a', 'b', 'target');
      await fs.ensureDir(outside);
      await fs.ensureDir(target);
      await fs.writeFile(joinPath(outside, 'secret.txt'), 'secret');

      const data = gzipSync(
        createRawTar([
          { path: 'repo/', type: 'dir' },
          { path: 'repo/ok.txt', type: 'file', body: 'ok' },
          // Relative symlinks out of the target directory
          {
            path: 'repo/rel-link',
            type: 'symlink',
            linkpath: '../../../outside/secret.txt',
          },
          {
            path: 'repo/dir-link',
            type: 'symlink',
            linkpath: '../../../outside',
          },
          // A file written through a symlink to a directory outside
          { path: 'repo/dir-link/pwned.txt', type: 'file', body: 'pwned' },
          // A symlink that is safe, then one through it that is not
          { path: 'repo/self', type: 'symlink', linkpath: '.' },
          {
            path: 'repo/self/chain',
            type: 'symlink',
            linkpath: '../../../outside',
          },
          { path: 'repo/self/chain/pwned2.txt', type: 'file', body: 'pwned' },
          // Hard links to files outside
          {
            path: 'repo/hard-link',
            type: 'hardlink',
            linkpath: '../../../outside/secret.txt',
          },
          {
            path: 'repo/abs-hard-link',
            type: 'hardlink',
            linkpath: joinPath(outside, 'secret.txt'),
          },
          // Paths that climb out of the target directory
          {
            path: 'repo/../../../outside/pwned3.txt',
            type: 'file',
            body: 'pwned',
          },
          { path: `${outside}/pwned4.txt`, type: 'file', body: 'pwned' },
        ]),
      );

      const dir = await new TarArchiveResponse(
        Readable.from(data),
        '',
        targetDir.path,
        'etag',
      ).dir({ targetDir: target });

      await expect(fs.readFile(joinPath(dir, 'ok.txt'), 'utf8')).resolves.toBe(
        'ok',
      );
      await expect(fs.readdir(outside)).resolves.toEqual(['secret.txt']);
      await expect(
        fs.readFile(joinPath(outside, 'secret.txt'), 'utf8'),
      ).resolves.toBe('secret');
      await expect(fs.readdir(root)).resolves.toEqual(['a', 'outside']);
      // None of the links may be extracted as a link
      const kinds = await Promise.all(
        ['rel-link', 'dir-link', 'hard-link', 'abs-hard-link'].map(
          async name => {
            const stat = await fs
              .lstat(joinPath(dir, name))
              .catch(() => undefined);
            if (!stat) {
              return 'missing';
            }
            if (stat.isSymbolicLink()) {
              return 'symlink';
            }
            return stat.nlink > 1 && !stat.isDirectory() ? 'hardlink' : 'plain';
          },
        ),
      );
      expect(kinds).not.toContain('symlink');
      expect(kinds).not.toContain('hardlink');
    });

    it('should extract symlinks with relative targets within archive', async () => {
      const archiveSourceDir = tempDir.resolve('source2');
      await fs.ensureDir(joinPath(archiveSourceDir, 'repo', 'subdir'));
      await fs.writeFile(
        joinPath(archiveSourceDir, 'repo', 'target.txt'),
        'target content',
      );

      // Create a relative symlink pointing to a file within the archive
      await fs.symlink(
        '../target.txt',
        joinPath(archiveSourceDir, 'repo', 'subdir', 'rel-link'),
      );

      const tarballPath = tempDir.resolve('archive2.tar.gz');
      await tar.create(
        { gzip: true, file: tarballPath, cwd: archiveSourceDir },
        ['repo'],
      );

      const stream = fs.createReadStream(tarballPath);
      const res = new TarArchiveResponse(stream, '', targetDir.path, 'etag');

      targetDir.addContent({ out2: {} });
      const dir = await res.dir({ targetDir: targetDir.resolve('out2') });

      // The symlink should be extracted and point to the correct file
      const linkPath = joinPath(dir, 'subdir', 'rel-link');
      const stats = await fs.lstat(linkPath);
      expect(stats.isSymbolicLink()).toBe(true);

      // Following the symlink should give us the target content
      await expect(fs.readFile(linkPath, 'utf8')).resolves.toBe(
        'target content',
      );
    });
  });
});
