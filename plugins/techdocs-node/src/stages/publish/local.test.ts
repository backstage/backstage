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

import { overridePackagePathResolution } from '@backstage/backend-plugin-api/testUtils';
import { ConfigReader } from '@backstage/config';
import express from 'express';
import request from 'supertest';
import * as os from 'node:os';
import { LocalPublish } from './local';
import fs from 'fs-extra';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  createMockDirectory,
  mockServices,
} from '@backstage/backend-test-utils';

const createMockEntity = (annotations = {}, lowerCase = false) => {
  return {
    apiVersion: 'version',
    kind: lowerCase ? 'testkind' : 'TestKind',
    metadata: {
      name: 'test-component-name',
      annotations: {
        ...annotations,
      },
    },
  };
};

const testDiscovery = mockServices.discovery.mock({
  getBaseUrl: async () => 'http://localhost:7007/api/techdocs',
});

const mockPublishDir = createMockDirectory();

overridePackagePathResolution({
  packageName: '@backstage/plugin-techdocs-backend',
  paths: {
    'static/docs': mockPublishDir.path,
  },
});

const logger = mockServices.logger.mock();

describe('local publisher', () => {
  const mockDir = createMockDirectory();

  describe('publish', () => {
    beforeEach(() => {
      mockPublishDir.clear();
      mockDir.setContent({
        'index.html': '',
      });
    });

    it('should publish generated documentation dir', async () => {
      const mockConfig = new ConfigReader({});

      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const lowerMockEntity = createMockEntity(undefined, true);

      await publisher.publish({ entity: mockEntity, directory: mockDir.path });

      expect(await publisher.hasDocsBeenGenerated(mockEntity)).toBe(true);

      // Lower/upper should be treated the same.
      expect(await publisher.hasDocsBeenGenerated(lowerMockEntity)).toBe(true);
    });

    it('should remove files left over from a previous build, one publish at a time', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();

      mockDir.setContent({
        'index.html': 'v1',
        'old.html': 'old',
        _sources: { 'manifest.json': '{}', docs: { 'index.md': '# v1' } },
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });

      mockDir.setContent({ 'index.html': 'v2' });
      const response = await publisher.publish({
        entity: mockEntity,
        directory: mockDir.path,
      });

      // Removed files leave no empty directories behind, and are reported
      // so that their cached copies are invalidated
      expect(
        mockPublishDir.content({
          path: 'default/testkind/test-component-name',
        }),
      ).toEqual({ 'index.html': 'v2' });
      expect(response?.objects).toEqual(
        expect.arrayContaining([
          'default/testkind/test-component-name/index.html',
          'default/testkind/test-component-name/old.html',
          'default/testkind/test-component-name/_sources/docs/index.md',
        ]),
      );

      // A path can change between a file and a directory
      mockDir.setContent({
        'index.html': 'v2',
        'foo.html': 'file',
        'bar.html': { 'x.html': 'x' },
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({
        'index.html': 'v2',
        'foo.html': { 'index.html': 'dir' },
        'bar.html': 'file',
      });
      const changed = await publisher.publish({
        entity: mockEntity,
        directory: mockDir.path,
      });
      expect(
        mockPublishDir.content({
          path: 'default/testkind/test-component-name',
        }),
      ).toEqual({
        'index.html': 'v2',
        'foo.html': { 'index.html': 'dir' },
        'bar.html': 'file',
      });
      expect(changed?.objects).toEqual(
        expect.arrayContaining([
          'default/testkind/test-component-name/foo.html/index.html',
          'default/testkind/test-component-name/bar.html',
          'default/testkind/test-component-name/bar.html/x.html',
        ]),
      );

      // Symlinks left in the publish directory by earlier versions are never
      // followed, so removing a stale link leaves the files it pointed to in
      // place
      const siteDir = 'default/testkind/test-component-name';
      const linkInSite = (target: string, name: string) =>
        fs.symlinkSync(target, mockPublishDir.resolve(`${siteDir}/${name}`));
      mockDir.setContent({ 'index.html': 'v2', real: { 'x.html': 'x' } });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      linkInSite('real', 'alias');
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(
        mockPublishDir.content({
          path: 'default/testkind/test-component-name',
        }),
      ).toEqual({ 'index.html': 'v2', real: { 'x.html': 'x' } });

      // Files served through a removed directory symlink are reported from
      // the previous site's metadata, so that their cached copies are
      // invalidated
      mockDir.setContent({
        'index.html': 'v2',
        real: { 'x.html': 'x' },
        'techdocs_metadata.json': JSON.stringify({
          files: ['index.html', 'real/x.html', 'alias/x.html'],
        }),
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      linkInSite('real', 'alias');
      mockDir.setContent({ 'index.html': 'v2', real: { 'x.html': 'x' } });
      const unlinked = await publisher.publish({
        entity: mockEntity,
        directory: mockDir.path,
      });
      expect(unlinked?.objects).toEqual(
        expect.arrayContaining([`${siteDir}/alias`, `${siteDir}/alias/x.html`]),
      );

      // The same applies to an absolute symlink, whose target isn't
      // resolved when reading the metadata
      mockDir.setContent({
        'index.html': 'v2',
        real: { 'x.html': 'x' },
        'techdocs_metadata.json': JSON.stringify({
          files: ['index.html', 'real/x.html', 'abs/x.html', '../escape.html'],
        }),
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      linkInSite(mockPublishDir.resolve(`${siteDir}/real`), 'abs');
      mockDir.setContent({ 'index.html': 'v2', real: { 'x.html': 'x' } });
      const absUnlinked = await publisher.publish({
        entity: mockEntity,
        directory: mockDir.path,
      });
      expect(absUnlinked?.objects).toEqual(
        expect.arrayContaining([`${siteDir}/abs`, `${siteDir}/abs/x.html`]),
      );
      expect(absUnlinked?.objects).not.toContainEqual(
        expect.stringContaining('escape.html'),
      );

      // A directory replaced by a symlink in the new site is published as a
      // copy of what the link points to, and directories that the new site
      // contains are kept even when they are empty
      mockDir.setContent({
        'index.html': 'v2',
        alias: { sub: { 'x.html': 'x' } },
        foo: { 'old.html': 'old' },
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({ 'index.html': 'v2', real: { sub: {} }, foo: {} });
      fs.symlinkSync('real', path.join(mockDir.path, 'alias'));
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(fs.existsSync(mockPublishDir.resolve(`${siteDir}/real/sub`))).toBe(
        true,
      );
      expect(
        fs
          .lstatSync(mockPublishDir.resolve(`${siteDir}/alias/sub`))
          .isDirectory(),
      ).toBe(true);
      expect(fs.existsSync(mockPublishDir.resolve(`${siteDir}/foo`))).toBe(
        true,
      );
      expect(
        fs.existsSync(mockPublishDir.resolve(`${siteDir}/foo/old.html`)),
      ).toBe(false);

      // A path can change type and case at once, or become an empty directory
      mockDir.setContent({ 'index.html': 'v2', Foo: 'file', baz: 'file' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({
        'index.html': 'v2',
        foo: { 'index.html': 'dir' },
        baz: {},
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(
        mockPublishDir.content({
          path: 'default/testkind/test-component-name',
        }),
      ).toEqual({ 'index.html': 'v2', foo: { 'index.html': 'dir' }, baz: {} });

      // A file renamed only by case is stored under its new spelling, and on
      // case-insensitive file systems its old spelling is reported too, so
      // that cached copies under either spelling are invalidated
      mockDir.setContent({ 'index.html': 'v2', 'Page.html': 'old' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({ 'index.html': 'v2', 'page.html': 'new' });
      const renamed = await publisher.publish({
        entity: mockEntity,
        directory: mockDir.path,
      });
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v2',
        'page.html': 'new',
      });
      expect(renamed?.objects).toEqual(
        expect.arrayContaining([
          `${siteDir}/page.html`,
          `${siteDir}/Page.html`,
        ]),
      );

      // Overlapping publishes run one after the other, so whichever finishes
      // last is stored in full and neither deletes files the other copied.
      const otherDir = createMockDirectory();
      mockDir.setContent({ 'index.html': 'v3', 'a.html': 'a' });
      otherDir.setContent({ 'index.html': 'v4', 'b.html': 'b' });
      await Promise.all([
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
        publisher.publish({ entity: mockEntity, directory: otherDir.path }),
      ]);
      expect([
        { 'index.html': 'v3', 'a.html': 'a' },
        { 'index.html': 'v4', 'b.html': 'b' },
      ]).toContainEqual(
        mockPublishDir.content({
          path: 'default/testkind/test-component-name',
        }),
      );
    });

    it('should respect legacy casing', async () => {
      const mockConfig = new ConfigReader({
        techdocs: {
          legacyUseCaseSensitiveTripletPaths: true,
        },
      });

      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const lowerMockEntity = createMockEntity(undefined, true);

      await publisher.publish({ entity: mockEntity, directory: mockDir.path });

      expect(await publisher.hasDocsBeenGenerated(mockEntity)).toBe(true);

      // Lower/upper should be treated differently.
      expect(await publisher.hasDocsBeenGenerated(lowerMockEntity)).toBe(
        os.platform() === 'darwin', // MacOS is case-insensitive
      );

      // Overlapping publishes to paths that differ only by case share a lock
      // when they resolve to the same directory, so neither deletes the
      // files the other copied.
      const upperDir = createMockDirectory();
      const lowerDir = createMockDirectory();
      upperDir.setContent({ 'index.html': 'upper', 'a.html': 'a' });
      lowerDir.setContent({ 'index.html': 'lower', 'b.html': 'b' });
      await Promise.all([
        publisher.publish({ entity: mockEntity, directory: upperDir.path }),
        publisher.publish({
          entity: lowerMockEntity,
          directory: lowerDir.path,
        }),
      ]);
      const upper = mockPublishDir.content({
        path: 'default/TestKind/test-component-name',
      });
      const lower = mockPublishDir.content({
        path: 'default/testkind/test-component-name',
      });
      const upperFiles = { 'index.html': 'upper', 'a.html': 'a' };
      const lowerFiles = { 'index.html': 'lower', 'b.html': 'b' };
      // On case-insensitive file systems both paths are the same directory,
      // which holds whichever publish finished last, in full
      const expected =
        os.platform() === 'darwin'
          ? [
              [upperFiles, upperFiles],
              [lowerFiles, lowerFiles],
            ]
          : [[upperFiles, lowerFiles]];
      expect(expected).toContainEqual([upper, lower]);
    });

    it('should finish every write of a failed publish before the next one starts', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const siteDir = 'default/testkind/test-component-name';

      // One file fails to copy while the others are still being written
      const failingDir = createMockDirectory();
      const files: Record<string, string> = { 'index.html': 'v1' };
      for (let i = 0; i < 50; i++) {
        files[`page-${i}.html`] = `page ${i}`;
      }
      failingDir.setContent({ ...files, 'broken.html': 'broken' });
      const originalCopyFile = fs.copyFile.bind(fs);
      let copyStarted: () => void = () => {};
      const firstCopy = new Promise<void>(resolve => {
        copyStarted = resolve;
      });
      const failingCopies: Promise<unknown>[] = [];
      const copyFile = jest.spyOn(fs, 'copyFile').mockImplementation(((
        src: string,
        dest: string,
      ) => {
        if (!src.startsWith(failingDir.path)) {
          return originalCopyFile(src, dest);
        }
        copyStarted();
        const copy = src.endsWith('broken.html')
          ? Promise.reject(new Error('copy failed'))
          : new Promise(resolve => setTimeout(resolve, 20)).then(() =>
              originalCopyFile(src, dest),
            );
        failingCopies.push(copy.catch(() => {}));
        return copy;
      }) as any);

      mockDir.setContent({ 'index.html': 'v2' });
      const failing = publisher.publish({
        entity: mockEntity,
        directory: failingDir.path,
      });
      // Queue the next publish once the failing one is copying
      await firstCopy;
      const [failed, succeeded] = await Promise.allSettled([
        failing,
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ]);
      // Let any write of the failed publish finish before checking
      await Promise.all(failingCopies);
      copyFile.mockRestore();

      expect(failed.status).toBe('rejected');
      expect(succeeded.status).toBe('fulfilled');
      // Neither publish leaves a staging directory behind
      expect(mockPublishDir.content({ path: '.techdocs-staging' })).toEqual({});
      // No write from the failed publish lands after the queued one
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v2',
      });

      // Read-only files can be published again
      mockDir.setContent({ 'index.html': 'v2', 'ro.html': 'ro' });
      fs.chmodSync(mockDir.resolve('ro.html'), 0o444);
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v2',
        'ro.html': 'ro',
      });

      // A symlink in the new site replaces a file stored at the same path
      // with a copy of what it points to
      mockDir.setContent({ 'index.html': 'v2', 'link.html': 'file' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({ 'index.html': 'v2' });
      fs.symlinkSync('index.html', mockDir.resolve('link.html'));
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v2',
        'link.html': 'v2',
      });
    });

    it('should keep the published site when replacing it fails', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const siteDir = 'default/testkind/test-component-name';
      mockDir.setContent({ 'index.html': 'v1', 'old.html': 'old' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });

      // Moving the new site into place fails after the previous site has
      // been moved aside, so the previous site is moved back
      const originalRename = fs.rename.bind(fs);
      const rename = jest.spyOn(fs, 'rename').mockImplementation(((
        from: string,
        to: string,
      ) => {
        if (
          to === mockPublishDir.resolve(siteDir) &&
          !from.endsWith('-previous')
        ) {
          return Promise.reject(
            Object.assign(new Error('rename failed'), { code: 'EXDEV' }),
          );
        }
        return originalRename(from, to);
      }) as any);
      mockDir.setContent({ 'index.html': 'v2' });
      try {
        await expect(
          publisher.publish({ entity: mockEntity, directory: mockDir.path }),
        ).rejects.toThrow(/rename failed/);
      } finally {
        rename.mockRestore();
      }
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v1',
        'old.html': 'old',
      });
      expect(mockPublishDir.content({ path: '.techdocs-staging' })).toEqual({});
    });

    it('should clean up and report failures of each publishing step', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const siteDir = 'default/testkind/test-component-name';
      const sitePath = mockPublishDir.resolve(siteDir);
      const staging = () =>
        Object.keys(
          mockPublishDir.content({ path: '.techdocs-staging' }) ?? {},
        );
      const fail = (message: string) =>
        Promise.reject(Object.assign(new Error(message), { code: 'EXDEV' }));
      const originalRename = fs.rename.bind(fs);
      const originalRm = fs.rm.bind(fs);
      mockDir.setContent({ 'index.html': 'v1' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({ 'index.html': 'v2' });

      // Moving the published site aside fails: the site is kept, and the
      // staged copy is removed
      let rename = jest
        .spyOn(fs, 'rename')
        .mockImplementation(((from: string, to: string) =>
          from === sitePath
            ? fail('move aside failed')
            : originalRename(from, to)) as any);
      await expect(
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow('move aside failed');
      rename.mockRestore();
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v1',
      });
      expect(staging()).toEqual([]);

      // Replacing the site and restoring the previous one both fail: the
      // original error is reported with where the previous site is kept
      rename = jest
        .spyOn(fs, 'rename')
        .mockImplementation(((from: string, to: string) =>
          to === sitePath
            ? fail(
                from.endsWith('-previous')
                  ? 'restore failed'
                  : 'replace failed',
              )
            : originalRename(from, to)) as any);
      const error = await publisher
        .publish({ entity: mockEntity, directory: mockDir.path })
        .catch(e => e);
      rename.mockRestore();
      expect(error.message).toMatch(/restore failed/);
      expect(error.cause.message).toBe('replace failed');
      const [retired] = staging();
      expect(retired).toMatch(/-previous$/);
      expect(error.message).toContain(retired);
      expect(
        mockPublishDir.content({ path: `.techdocs-staging/${retired}` }),
      ).toEqual({ 'index.html': 'v1' });

      // Copying fails and so does removing the staged copy: the copy error
      // is reported rather than the cleanup error
      const copyFile = jest
        .spyOn(fs, 'copyFile')
        .mockImplementation((() => fail('copy failed')) as any);
      const rm = jest
        .spyOn(fs, 'rm')
        .mockImplementation((() => fail('cleanup failed')) as any);
      await expect(
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow('copy failed');
      copyFile.mockRestore();
      rm.mockRestore();
      await originalRm(mockPublishDir.resolve('.techdocs-staging'), {
        recursive: true,
      });

      // Staging entries left over from publishes that didn't finish are
      // removed once they are old, and recent ones are kept
      const old = `${Date.now() - 2 * 24 * 60 * 60 * 1000}-old`;
      const recent = `${Date.now()}-recent`;
      mockPublishDir.addContent({
        '.techdocs-staging': {
          [old]: { 'index.html': 'old' },
          [recent]: { 'index.html': 'recent' },
          'not-a-timestamp': {},
        },
      });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(staging().sort()).toEqual(['not-a-timestamp', recent].sort());
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v2',
      });

      // Sites can't be published into the staging directory
      await expect(
        publisher.publish({
          entity: {
            ...mockEntity,
            metadata: {
              ...mockEntity.metadata,
              namespace: '.techdocs-staging',
            },
          },
          directory: mockDir.path,
        }),
      ).rejects.toThrow(/reserved for staging/);
    });

    it('should throw with unsafe triplet', async () => {
      const mockConfig = new ConfigReader({});
      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = {
        ...createMockEntity(),
        ...{
          kind: '..',
          metadata: { name: '..', namespace: '..' },
        },
      };

      await expect(() =>
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow('Unable to publish TechDocs site');
    });

    it('should throw with unsafe name', async () => {
      const mockConfig = new ConfigReader({});
      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = {
        ...createMockEntity(),
        ...{
          kind: 'component',
          metadata: {
            name: path.join('..', 'component', 'other-component'),
            namespace: 'default',
          },
        },
      };

      await expect(() =>
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow('Unable to publish TechDocs site');
    });

    it('should reject symlinks pointing outside the output directory', async () => {
      const mockConfig = new ConfigReader({});
      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();

      mockDir.setContent({
        'index.html': '',
      });
      await fs.symlink('/etc/passwd', path.join(mockDir.path, 'leaked'));

      await expect(() =>
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow('points outside the output directory');
    });

    it('should reject external symlinks in nested subdirectories', async () => {
      const mockConfig = new ConfigReader({});
      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();

      mockDir.setContent({
        'index.html': '',
        subdir: {
          'page.html': '',
        },
      });
      await fs.symlink(
        '/etc/passwd',
        path.join(mockDir.path, 'subdir', 'secret'),
      );

      await expect(() =>
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow('points outside the output directory');
    });

    it('should allow symlinks pointing within the output directory', async () => {
      const mockConfig = new ConfigReader({});
      const publisher = LocalPublish.fromConfig(
        mockConfig,
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();

      mockDir.setContent({
        'index.html': 'content',
      });
      await fs.symlink(
        path.join(mockDir.path, 'index.html'),
        path.join(mockDir.path, 'linked.html'),
      );

      await expect(
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).resolves.toBeDefined();

      // The published site contains copies rather than symlinks
      const published = mockPublishDir.resolve(
        'default/testkind/test-component-name/linked.html',
      );
      expect(fs.lstatSync(published).isSymbolicLink()).toBe(false);
      expect(fs.readFileSync(published, 'utf8')).toBe('content');

      // A symlink to a directory that contains it is rejected
      mockDir.setContent({ 'index.html': 'content', sub: {} });
      await fs.symlink('..', path.join(mockDir.path, 'sub', 'loop'));
      await expect(
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ).rejects.toThrow(/points to a directory that contains it/);
    });

    it('should reject publishing from a directory that overlaps the published site', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const siteDir = 'default/testkind/test-component-name';
      mockDir.setContent({ 'index.html': 'content' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });

      // The published site itself, a symlink to it, and a directory inside
      // it are all rejected, and the site is left as it was
      const linkDir = createMockDirectory();
      fs.symlinkSync(
        mockPublishDir.resolve(siteDir),
        path.join(linkDir.path, 'site'),
      );
      fs.mkdirSync(mockPublishDir.resolve(`${siteDir}/inner`));
      for (const directory of [
        mockPublishDir.resolve(siteDir),
        path.join(linkDir.path, 'site'),
        mockPublishDir.resolve(`${siteDir}/inner`),
      ]) {
        await expect(
          publisher.publish({ entity: mockEntity, directory }),
        ).rejects.toThrow(/the directories overlap/);
      }
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'content',
        inner: {},
      });
    });

    it('should fail without changing the site when a file cannot be read', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      const mockEntity = createMockEntity();
      const siteDir = 'default/testkind/test-component-name';
      mockDir.setContent({ 'index.html': 'v1', docs: { 'page.html': 'p' } });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });

      const pagePath = path.join(mockDir.path, 'docs', 'page.html');
      const originalStat = fs.stat.bind(fs);
      const stat = jest.spyOn(fs, 'stat').mockImplementation(((
        p: string,
        ...rest: any[]
      ) => {
        if (p === pagePath) {
          return Promise.reject(
            Object.assign(new Error('permission denied'), {
              code: 'EACCES',
            }),
          );
        }
        return (originalStat as any)(p, ...rest);
      }) as any);
      try {
        await expect(
          publisher.publish({ entity: mockEntity, directory: mockDir.path }),
        ).rejects.toThrow(/permission denied/);
      } finally {
        stat.mockRestore();
      }
      expect(mockPublishDir.content({ path: siteDir })).toEqual({
        'index.html': 'v1',
        docs: { 'page.html': 'p' },
      });
    });

    it('should reject entries that are neither files nor directories', async () => {
      // Windows has no named pipes in the file system
      if (process.platform === 'win32') {
        return;
      }
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
      );
      mockDir.setContent({ 'index.html': 'content' });
      execFileSync('mkfifo', [path.join(mockDir.path, 'pipe')]);
      await expect(
        publisher.publish({
          entity: createMockEntity(),
          directory: mockDir.path,
        }),
      ).rejects.toThrow(/Unsupported file type/);
    });
  });

  describe('docsRouter', () => {
    const mockConfig = new ConfigReader({});
    const publisher = LocalPublish.fromConfig(
      mockConfig,
      logger,
      testDiscovery,
    );
    let app: express.Express;

    beforeEach(() => {
      app = express().use(publisher.docsRouter());
      mockPublishDir.setContent({
        'unsafe.html': '<html></html>',
        'unsafe.svg': '<svg></svg>',
        default: {
          testkind: {
            testname: {
              'index.html': 'found it',
            },
          },
        },
      });
    });

    it('should not serve sites that are being assembled', async () => {
      mockPublishDir.addContent({
        '.techdocs-staging': { 'some-id': { 'index.html': 'staged' } },
      });
      for (const url of [
        '/.techdocs-staging/some-id/index.html',
        '/%2Etechdocs-staging/some-id/index.html',
        '/.TECHDOCS-STAGING/some-id/index.html',
        '//.techdocs-staging/some-id/index.html',
        '/%5C.techdocs-staging/some-id/index.html',
        '/%2e/.techdocs-staging/some-id/index.html',
        '/./.techdocs-staging/some-id/index.html',
        '/default/%2e%2e/.techdocs-staging/some-id/index.html',
        // Other spellings that case-insensitive file systems accept, and
        // any other top-level dot-directory
        `/${encodeURIComponent('.techdocs-\u017Ftaging')}/some-id/index.html`,
        '/.other/some-id/index.html',
      ]) {
        const response = await request(app).get(url);
        expect(response.status).toBe(404);
      }
    });

    it('should pass text/plain content-type for unsafe types', async () => {
      const htmlResponse = await request(app).get(`/unsafe.html`);
      expect(htmlResponse.text).toEqual('<html></html>');
      expect(htmlResponse.header).toMatchObject({
        'content-type': 'text/plain; charset=utf-8',
      });

      const svgResponse = await request(app).get(`/unsafe.svg`);
      expect(svgResponse.text).toEqual('<svg></svg>');
      expect(svgResponse.header).toMatchObject({
        'content-type': 'text/plain; charset=utf-8',
      });
    });

    it('should redirect case-sensitive triplet path to lower-case', async () => {
      const response = await request(app)
        .get('/default/TestKind/TestName/index.html')
        .expect('Location', '/default/testkind/testname/index.html');
      expect(response.status).toBe(301);
    });

    it('should resolve lower-case triplet path content eventually', async () => {
      const response = await request(app)
        .get('/default/TestKind/TestName/index.html')
        .redirects(1);
      expect(response.text).toEqual('found it');
    });

    it('should not redirect when legacy case setting is used', async () => {
      const legacyConfig = new ConfigReader({
        techdocs: {
          legacyUseCaseSensitiveTripletPaths: true,
        },
      });
      const legacyPublisher = LocalPublish.fromConfig(
        legacyConfig,
        logger,
        testDiscovery,
      );
      app = express().use(legacyPublisher.docsRouter());

      const response = await request(app).get(
        '/default/TestKind/TestName/index.html',
      );
      expect(response.status).toBe(os.platform() === 'darwin' ? 200 : 404);
    });

    it('should work with a configured directory', async () => {
      const customConfig = new ConfigReader({
        techdocs: {
          publisher: {
            local: {
              publishDirectory: mockDir.path,
            },
          },
        },
      });
      mockDir.setContent({
        'index.html': 'found it',
      });
      const legacyPublisher = LocalPublish.fromConfig(
        customConfig,
        logger,
        testDiscovery,
      );
      app = express().use(legacyPublisher.docsRouter());

      const response = await request(app).get('/index.html');
      expect(response.status).toBe(200);
      expect(response.text).toEqual('found it');
    });
  });
});
