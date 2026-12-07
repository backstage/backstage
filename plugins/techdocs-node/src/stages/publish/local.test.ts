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

      // Symlinks are never followed, so removing a stale link leaves the
      // files it pointed to in place
      mockDir.setContent({ 'index.html': 'v2', real: { 'x.html': 'x' } });
      fs.symlinkSync('real', path.join(mockDir.path, 'alias'));
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({ 'index.html': 'v2', real: { 'x.html': 'x' } });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(
        mockPublishDir.content({
          path: 'default/testkind/test-component-name',
        }),
      ).toEqual({ 'index.html': 'v2', real: { 'x.html': 'x' } });

      // Files served through a removed directory symlink are reported from
      // the previous site's metadata, so that their cached copies are
      // invalidated
      const siteDir = 'default/testkind/test-component-name';
      mockDir.setContent({
        'index.html': 'v2',
        real: { 'x.html': 'x' },
        'techdocs_metadata.json': JSON.stringify({
          files: ['index.html', 'real/x.html', 'alias/x.html'],
        }),
      });
      fs.symlinkSync('real', path.join(mockDir.path, 'alias'));
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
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
      fs.symlinkSync(
        path.join(mockDir.path, 'real'),
        path.join(mockDir.path, 'abs'),
      );
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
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

      // Replacing a directory with a symlink never removes directories
      // reached through the new link, and directories that the new site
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

      // A file that can't be read makes the first publish fail part way
      const failingDir = createMockDirectory();
      const files: Record<string, string> = { 'index.html': 'v1' };
      for (let i = 0; i < 50; i++) {
        files[`page-${i}.html`] = `page ${i}`;
      }
      failingDir.setContent({ ...files, 'unreadable.html': 'secret' });
      fs.chmodSync(failingDir.resolve('unreadable.html'), 0o000);

      mockDir.setContent({ 'index.html': 'v2' });
      const [failed, succeeded] = await Promise.allSettled([
        publisher.publish({ entity: mockEntity, directory: failingDir.path }),
        publisher.publish({ entity: mockEntity, directory: mockDir.path }),
      ]);
      fs.chmodSync(failingDir.resolve('unreadable.html'), 0o644);

      expect(failed.status).toBe('rejected');
      expect(succeeded.status).toBe('fulfilled');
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

      // A symlink can replace a file stored at the same path
      mockDir.setContent({ 'index.html': 'v2', 'link.html': 'file' });
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      mockDir.setContent({ 'index.html': 'v2' });
      fs.symlinkSync('index.html', mockDir.resolve('link.html'));
      await publisher.publish({ entity: mockEntity, directory: mockDir.path });
      expect(
        fs.readlinkSync(mockPublishDir.resolve(`${siteDir}/link.html`)),
      ).toBe('index.html');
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
