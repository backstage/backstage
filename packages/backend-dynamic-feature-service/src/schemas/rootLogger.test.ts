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

import { createServiceFactory } from '@backstage/backend-plugin-api';
import {
  createMockDirectory,
  mockServices,
  ServiceFactoryTester,
} from '@backstage/backend-test-utils';
import { Writable } from 'node:stream';
import * as winston from 'winston';
import { dynamicPluginsRootLoggerServiceFactory } from './rootLogger';
import { dynamicPluginsSchemasServiceRef } from './schemas';

describe('dynamicPluginsRootLoggerServiceFactory', () => {
  const mockDir = createMockDirectory();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should redact the secrets of packages that are not resolvable by name', async () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'root',
        private: true,
        workspaces: ['packages/*'],
      }),
      'yarn.lock': '',
      'packages/unlinked/package.json': JSON.stringify({
        name: 'unlinked-package',
        version: '1.0.0',
        configSchema: {
          type: 'object',
          properties: { custom: { type: 'string', visibility: 'secret' } },
        },
      }),
    });
    jest.spyOn(process, 'cwd').mockReturnValue(mockDir.path);

    let output = '';
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        output += chunk;
        callback();
      },
    });

    const logger = await ServiceFactoryTester.from(
      dynamicPluginsRootLoggerServiceFactory({
        format: winston.format.simple(),
        transports: [new winston.transports.Stream({ stream })],
      }),
      {
        dependencies: [
          mockServices.rootConfig.factory({ data: { custom: 'my-secret' } }),
          createServiceFactory({
            service: dynamicPluginsSchemasServiceRef,
            deps: {},
            factory: () => ({
              addDynamicPluginsSchemas: async schema => ({ schema }),
            }),
          }),
        ],
      },
    ).getSubject();
    logger.info('the value is my-secret');

    expect(output).toContain('the value is ***');
    expect(output).not.toContain('my-secret');
  });
});
