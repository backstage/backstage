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
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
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

// Replaced in tests where the backend package can't be found
let resolveBackendStaticDocs = () => mockPublishDir.path;

overridePackagePathResolution({
  packageName: '@backstage/plugin-techdocs-backend',
  paths: {
    'static/docs': () => resolveBackendStaticDocs(),
  },
});

const logger = mockServices.logger.mock();

// Starts the backend in a directory that isn't a project, so that the backend
// package found by name, a mock directory, is used as is, unless a test sets up
// a project of its own
const noProjectDir = createMockDirectory();
let targetPathsOverride = overrideTargetPaths({ dir: noProjectDir.path });
afterAll(() => targetPathsOverride.restore());

function withProject<T>(projectDir: string, fn: () => Promise<T>): Promise<T> {
  targetPathsOverride.restore();
  targetPathsOverride = overrideTargetPaths({ dir: projectDir });
  return fn().finally(() => {
    targetPathsOverride.restore();
    targetPathsOverride = overrideTargetPaths({ dir: noProjectDir.path });
  });
}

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
  describe('publish directory', () => {
    const defaultDir = createMockDirectory();
    let app: express.Express;

    beforeEach(() => {
      mockPublishDir.setContent({ 'index.html': 'backend package' });
      defaultDir.setContent({ 'index.html': 'default directory' });
      mockDir.setContent({ 'index.html': 'configured directory' });
    });

    afterEach(() => {
      resolveBackendStaticDocs = () => mockPublishDir.path;
    });

    it('should use the default directory from the settings', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({}),
        logger,
        testDiscovery,
        { defaultPublishDirectory: defaultDir.path },
      );
      app = express().use(publisher.docsRouter());

      const response = await request(app).get('/index.html');
      expect(response.text).toEqual('default directory');
    });

    it('should prefer the configured directory over the default directory', async () => {
      const publisher = LocalPublish.fromConfig(
        new ConfigReader({
          techdocs: {
            publisher: { local: { publishDirectory: mockDir.path } },
          },
        }),
        logger,
        testDiscovery,
        { defaultPublishDirectory: defaultDir.path },
      );
      app = express().use(publisher.docsRouter());

      const response = await request(app).get('/index.html');
      expect(response.text).toEqual('configured directory');
    });

    it('should use a default directory from the settings that is outside of the project as is', async () => {
      const projectDir = createMockDirectory({
        content: {
          'package.json': '{}',
          'node_modules/.cache/backstage/techdocs/index.html': 'project cache',
        },
      });
      const infoLogger = mockServices.logger.mock();
      await withProject(projectDir.path, async () => {
        const publisher = LocalPublish.fromConfig(
          new ConfigReader({}),
          infoLogger,
          testDiscovery,
          { defaultPublishDirectory: defaultDir.path },
        );
        app = express().use(publisher.docsRouter());

        const response = await request(app).get('/index.html');
        expect(response.text).toEqual('default directory');
      });
      expect(infoLogger.info).not.toHaveBeenCalledWith(
        expect.stringContaining('is outside of the project'),
      );
    });

    it('should use a cache directory of the project when the backend package found by name is outside of it', async () => {
      const projectDir = createMockDirectory({
        content: {
          'package.json': '{}',
          'node_modules/.cache/backstage/techdocs/index.html': 'project cache',
        },
      });
      await withProject(projectDir.path, async () => {
        const publisher = LocalPublish.fromConfig(
          new ConfigReader({}),
          logger,
          testDiscovery,
        );
        app = express().use(publisher.docsRouter());

        const response = await request(app).get('/index.html');
        expect(response.text).toEqual('project cache');
      });
    });

    it('should warn when it falls back to the temporary directory', async () => {
      resolveBackendStaticDocs = () => {
        throw Object.assign(new Error('Cannot find module'), {
          code: 'MODULE_NOT_FOUND',
        });
      };
      const warnLogger = mockServices.logger.mock();
      LocalPublish.fromConfig(new ConfigReader({}), warnLogger, testDiscovery);

      expect(warnLogger.warn).toHaveBeenCalledWith(
        expect.stringContaining(
          `the local publisher uses the temporary directory ${os.tmpdir()} instead`,
        ),
      );
    });
  });
});
