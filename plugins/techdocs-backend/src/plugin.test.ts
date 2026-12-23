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

import { createBackendModule } from '@backstage/backend-plugin-api';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import {
  createMockDirectory,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import {
  GeneratorBase,
  Publisher,
  PublisherBase,
  techdocsGeneratorExtensionPoint,
  techdocsPublisherExtensionPoint,
} from '@backstage/plugin-techdocs-node';
import { resolve as resolvePath } from 'node:path';
import { techdocsPlugin } from './plugin';

const generator: GeneratorBase = { run: jest.fn() };

const moduleRegistering = (key: string) =>
  createBackendModule({
    pluginId: 'techdocs',
    moduleId: `test-${key}`,
    register(env) {
      env.registerInit({
        deps: { generators: techdocsGeneratorExtensionPoint },
        async init({ generators }) {
          generators.registerGenerator(key, generator);
        },
      });
    },
  });

describe('techdocsPlugin', () => {
  it.each(['mkdocs', 'techdocs'])(
    'rejects registerGenerator for the built-in "%s" engine',
    async key => {
      await expect(
        startTestBackend({
          features: [techdocsPlugin, moduleRegistering(key)],
        }),
      ).rejects.toThrow(
        `Cannot register a generator for the built-in "${key}" engine; use setTechdocsGenerator to replace the default MkDocs generator`,
      );
    },
  );

  describe('local publisher directory', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('passes the static/docs directory of this package as the default', async () => {
      const fromConfig = jest.spyOn(Publisher, 'fromConfig');
      await startTestBackend({ features: [techdocsPlugin] });

      expect(fromConfig).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          publisherSettings: {
            local: {
              defaultPublishDirectory: resolvePath(
                __dirname,
                '..',
                'static/docs',
              ),
            },
          },
        }),
      );
    });

    it('lets modules replace the default directory', async () => {
      const fromConfig = jest.spyOn(Publisher, 'fromConfig');
      await startTestBackend({
        features: [
          techdocsPlugin,
          createBackendModule({
            pluginId: 'techdocs',
            moduleId: 'test-publisher-settings',
            register(env) {
              env.registerInit({
                deps: { publisher: techdocsPublisherExtensionPoint },
                async init({ publisher }) {
                  publisher.registerPublisherSettings('local', {
                    defaultPublishDirectory: '/custom/docs',
                  });
                },
              });
            },
          }),
        ],
      });

      expect(fromConfig).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          publisherSettings: {
            local: { defaultPublishDirectory: '/custom/docs' },
          },
        }),
      );
    });

    it('passes a cache directory of the project when the static/docs directory is outside of it', async () => {
      const projectDir = createMockDirectory({
        content: { 'package.json': '{}' },
      });
      const override = overrideTargetPaths({ dir: projectDir.path });
      const fromConfig = jest.spyOn(Publisher, 'fromConfig');
      try {
        await startTestBackend({ features: [techdocsPlugin] });
      } finally {
        override.restore();
      }

      expect(fromConfig).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          publisherSettings: {
            local: {
              defaultPublishDirectory: projectDir.resolve(
                'node_modules/.cache/backstage/techdocs',
              ),
            },
          },
        }),
      );
    });

    it('passes no default directory when a directory is configured', async () => {
      const fromConfig = jest.spyOn(Publisher, 'fromConfig');
      await startTestBackend({
        features: [
          techdocsPlugin,
          mockServices.rootConfig.factory({
            data: {
              techdocs: {
                publisher: { local: { publishDirectory: '/configured/docs' } },
              },
            },
          }),
        ],
      });

      expect(fromConfig).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ publisherSettings: {} }),
      );
    });

    it.each([
      ['an unknown publisher type', 'unknownType', true],
      ['a remote publisher type', 'awsS3', false],
    ])(
      'passes the default directory for %s only when it uses the local publisher',
      async (_name, type, expected) => {
        const fromConfig = jest
          .spyOn(Publisher, 'fromConfig')
          .mockResolvedValue({
            getReadiness: async () => ({ isAvailable: true }),
            docsRouter: () => (_req, _res, next) => next(),
          } as Partial<PublisherBase> as PublisherBase);
        await startTestBackend({
          features: [
            techdocsPlugin,
            mockServices.rootConfig.factory({
              data: { techdocs: { publisher: { type } } },
            }),
          ],
        });

        expect(fromConfig).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            publisherSettings: expected
              ? {
                  local: {
                    defaultPublishDirectory: resolvePath(
                      __dirname,
                      '..',
                      'static/docs',
                    ),
                  },
                }
              : {},
          }),
        );
      },
    );
  });
});
