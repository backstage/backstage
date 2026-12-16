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

import { FileReaderProcessor } from './FileReaderProcessor';
import {
  CatalogProcessorEntityResult,
  CatalogProcessorErrorResult,
  CatalogProcessorResult,
} from '@backstage/plugin-catalog-node';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { defaultEntityDataParser } from '../util/parse';

describe('FileReaderProcessor', () => {
  const fixturesRoot = path.join(
    __dirname,
    '__fixtures__',
    'fileReaderProcessor',
  );

  it('should load from file', async () => {
    const processor = new FileReaderProcessor();
    const spec = {
      type: 'file',
      target: `${path.join(fixturesRoot, 'component.yaml')}`,
    };

    const generated = (await new Promise<CatalogProcessorResult>(emit =>
      processor.readLocation(spec, false, emit, defaultEntityDataParser),
    )) as CatalogProcessorEntityResult;

    expect(generated.type).toBe('entity');
    expect(generated.location).toEqual(spec);
    expect(generated.entity).toEqual({
      kind: 'Component',
      metadata: { name: 'component-test' },
    });
  });

  it('should fail load from file with error', async () => {
    const processor = new FileReaderProcessor();
    const spec = {
      type: 'file',
      target: `${path.join(fixturesRoot, 'missing.yaml')}`,
    };

    const generated = (await new Promise<CatalogProcessorResult>(emit =>
      processor.readLocation(spec, false, emit, defaultEntityDataParser),
    )) as CatalogProcessorErrorResult;

    expect(generated.type).toBe('error');
    expect(generated.location).toBe(spec);
    expect(generated.error.name).toBe('NotFoundError');
    expect(generated.error.message).toBe(
      `file ${path.join(fixturesRoot, 'missing.yaml')} does not exist`,
    );
  });

  it.each([
    ['recursive glob', path.join(fixturesRoot, '**', '*.yaml')],
    ['brace expansion', path.join(fixturesRoot, '**', '*.{yaml,yml}')],
    [
      'relative target',
      path.join(path.relative(process.cwd(), fixturesRoot), '**', '*.yaml'),
    ],
  ])('should support %s', async (_name, target) => {
    const processor = new FileReaderProcessor();

    const results: CatalogProcessorResult[] = [];

    await processor.readLocation(
      { type: 'file', target },
      false,
      result => results.push(result),
      defaultEntityDataParser,
    );

    const matchedFiles = results
      .filter(
        (result): result is CatalogProcessorEntityResult =>
          result.type === 'entity',
      )
      .map(result => path.resolve(result.location.target))
      .toSorted();

    expect(matchedFiles).toEqual(
      [
        path.join(fixturesRoot, 'component.yaml'),
        path.join(fixturesRoot, 'dir', 'api.yaml'),
      ].toSorted(),
    );
  });

  async function readEntityFiles(target: string, optional = false) {
    const results: CatalogProcessorResult[] = [];
    await new FileReaderProcessor().readLocation(
      { type: 'file', target },
      optional,
      result => results.push(result),
      defaultEntityDataParser,
    );
    return {
      results,
      files: results
        .filter(
          (result): result is CatalogProcessorEntityResult =>
            result.type === 'entity',
        )
        .map(result => path.resolve(result.location.target))
        .toSorted(),
    };
  }

  it.each([
    ['single star', 'c*.yaml', ['component.yaml']],
    ['single star in directory', path.join('dir', '*.yaml'), ['dir/api.yaml']],
    ['globstar in the middle', path.join('**', 'api.yaml'), ['dir/api.yaml']],
    ['question mark', path.join('dir', '?pi.yaml'), ['dir/api.yaml']],
    ['character class', path.join('dir', '[a]pi.yaml'), ['dir/api.yaml']],
    [
      'negated character class',
      path.join('dir', '[!x]pi.yaml'),
      ['dir/api.yaml'],
    ],
    ['extglob alternatives', '@(component|other).yaml', ['component.yaml']],
    ['extglob negation', '!(api).yaml', ['component.yaml']],
    ['no match', '*.nomatch', []],
  ])('should support %s', async (_name, pattern, expected) => {
    const { files } = await readEntityFiles(path.join(fixturesRoot, pattern));

    expect(files).toEqual(
      expected.map(file => path.join(fixturesRoot, file)).toSorted(),
    );
  });

  it('should report a missing glob match unless optional', async () => {
    const target = path.join(fixturesRoot, '*.nomatch');

    const required = await readEntityFiles(target, false);
    expect(required.results).toEqual([
      expect.objectContaining({
        type: 'error',
        error: expect.objectContaining({ name: 'NotFoundError' }),
      }),
    ]);

    const optional = await readEntityFiles(target, true);
    expect(optional.results).toEqual([]);
  });

  it('should emit an error when the target is a directory', async () => {
    const { results } = await readEntityFiles(path.join(fixturesRoot, 'dir'));

    expect(results).toEqual([
      expect.objectContaining({
        type: 'error',
        error: expect.objectContaining({
          message: expect.stringMatching(/EISDIR/),
        }),
      }),
    ]);
  });

  describe('with a temporary directory', () => {
    let tmpDir: string;

    beforeEach(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'file-reader-'));
      const entity = (name: string) =>
        `kind: Component\nmetadata:\n  name: ${name}\n`;
      await fs.mkdir(path.join(tmpDir, '.hiddenDir'));
      await fs.writeFile(path.join(tmpDir, 'visible.yaml'), entity('visible'));
      await fs.writeFile(path.join(tmpDir, '.hidden.yaml'), entity('hidden'));
      await fs.writeFile(
        path.join(tmpDir, '.hiddenDir', 'inner.yaml'),
        entity('inner'),
      );
    });

    afterEach(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    it('should not match dotfiles or dot directories with wildcards', async () => {
      const { files } = await readEntityFiles(
        path.join(tmpDir, '**', '*.yaml'),
      );

      expect(files).toEqual([path.join(tmpDir, 'visible.yaml')]);
    });

    it('should match dotfiles when the dot is explicit in the pattern', async () => {
      const { files } = await readEntityFiles(path.join(tmpDir, '.*.yaml'));

      expect(files).toEqual([path.join(tmpDir, '.hidden.yaml')]);
    });

    it('should read a literal path to a dotfile', async () => {
      const { files } = await readEntityFiles(
        path.join(tmpDir, '.hiddenDir', 'inner.yaml'),
      );

      expect(files).toEqual([path.join(tmpDir, '.hiddenDir', 'inner.yaml')]);
    });
  });

  describe('symlinks', () => {
    let tmpDir: string;

    beforeEach(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'file-reader-link-'));
      await fs.mkdir(path.join(tmpDir, 'real'));
      await fs.writeFile(
        path.join(tmpDir, 'real', 'a.yaml'),
        'kind: Component\nmetadata:\n  name: a\n',
      );
      await fs.mkdir(path.join(tmpDir, 'real', 'nested'));
      await fs.writeFile(
        path.join(tmpDir, 'real', 'nested', 'b.yaml'),
        'kind: Component\nmetadata:\n  name: b\n',
      );
      await fs.symlink('real', path.join(tmpDir, 'linkDir'), 'dir');
      await fs.symlink(
        path.join('real', 'a.yaml'),
        path.join(tmpDir, 'linkFile.yaml'),
        'file',
      );
    });

    afterEach(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    it('should match symlinked files', async () => {
      const { files } = await readEntityFiles(path.join(tmpDir, '*.yaml'));

      expect(files).toEqual([path.join(tmpDir, 'linkFile.yaml')]);
    });

    it('should traverse a symlinked directory named literally in the pattern', async () => {
      const { files } = await readEntityFiles(
        path.join(tmpDir, 'linkDir', '*.yaml'),
      );

      expect(files).toEqual([path.join(tmpDir, 'linkDir', 'a.yaml')]);
    });

    it('should match files directly inside symlinked directories with a recursive glob', async () => {
      const { files } = await readEntityFiles(
        path.join(tmpDir, '**', '*.yaml'),
      );

      expect(files).toEqual(
        [
          path.join(tmpDir, 'linkDir', 'a.yaml'),
          path.join(tmpDir, 'linkFile.yaml'),
          path.join(tmpDir, 'real', 'a.yaml'),
          path.join(tmpDir, 'real', 'nested', 'b.yaml'),
        ].toSorted(),
      );
    });

    it('should emit an error for a broken symlink', async () => {
      await fs.symlink(
        'missing.yaml',
        path.join(tmpDir, 'broken.yaml'),
        'file',
      );

      const { results } = await readEntityFiles(path.join(tmpDir, '*.yaml'));

      expect(results).toContainEqual(
        expect.objectContaining({
          type: 'error',
          error: expect.objectContaining({
            message: expect.stringMatching(/ENOENT/),
          }),
        }),
      );
    });
  });
});
