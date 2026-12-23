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

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import { createSpecializedBackend } from './createSpecializedBackend';
import { BackendStartupError } from './BackendStartupError';

jest.setTimeout(30_000);

const defaultServiceFactories = [
  mockServices.rootLifecycle.factory(),
  mockServices.lifecycle.factory(),
  mockServices.rootLogger.factory(),
  mockServices.logger.factory(),
];

function listenerCounts() {
  return {
    unhandledRejection: process.listenerCount('unhandledRejection'),
    uncaughtException: process.listenerCount('uncaughtException'),
  };
}

async function spawnFailedStart(nodeEnv: 'test' | 'production') {
  const child = spawn(
    process.execPath,
    [
      '--eval',
      `
        require(${JSON.stringify(
          require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
        )});
        const { createSpecializedBackend } = require('@backstage/backend-app-api');
        const { mockServices } = require('@backstage/backend-test-utils');
        const { createBackendPlugin } = require('@backstage/backend-plugin-api');
        const backend = createSpecializedBackend({
          defaultServiceFactories: [
            mockServices.rootLifecycle.factory(),
            mockServices.lifecycle.factory(),
            mockServices.rootLogger.factory(),
            mockServices.logger.factory(),
          ],
        });
        backend.add(
          createBackendPlugin({
            pluginId: 'broken',
            register(reg) {
              reg.registerInit({
                deps: {},
                async init() {
                  throw new Error('boom');
                },
              });
            },
          }),
        );
        backend.start();
        setTimeout(() => {
          console.log('STILL_ALIVE');
          process.exit(0);
        }, 2000);
      `,
    ],
    {
      env: {
        ...process.env,
        NODE_ENV: nodeEnv,
      },
      timeout: 20_000,
    },
  );

  let stdout = '';
  let stderr = '';
  child.stdout?.on('data', data => {
    stdout += data;
  });
  child.stderr?.on('data', data => {
    stderr += data;
  });

  try {
    const [status] = await once(child, 'close');
    return { status, stdout, stderr };
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
    }
  }
}

describe('BackendInitializer process error handlers', () => {
  const env = process.env as Record<string, string | undefined>;
  let originalNodeEnv: string | undefined;

  beforeEach(() => {
    originalNodeEnv = env.NODE_ENV;
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) {
      delete env.NODE_ENV;
    } else {
      env.NODE_ENV = originalNodeEnv;
    }
  });

  it('registers process error handlers outside the test environment and removes them on stop', async () => {
    const backend = createSpecializedBackend({ defaultServiceFactories });
    backend.add(
      createBackendPlugin({
        pluginId: 'healthy',
        register(reg) {
          reg.registerInit({
            deps: {},
            async init() {},
          });
        },
      }),
    );

    env.NODE_ENV = 'test';
    const testCounts = listenerCounts();
    await backend.start();
    expect(listenerCounts()).toEqual(testCounts);
    await backend.stop();
    expect(listenerCounts()).toEqual(testCounts);

    const productionBackend = createSpecializedBackend({
      defaultServiceFactories,
    });
    productionBackend.add(
      createBackendPlugin({
        pluginId: 'healthy',
        register(reg) {
          reg.registerInit({
            deps: {},
            async init() {},
          });
        },
      }),
    );

    env.NODE_ENV = 'production';
    const productionCounts = listenerCounts();
    await productionBackend.start();
    expect(listenerCounts()).toEqual({
      unhandledRejection: productionCounts.unhandledRejection + 1,
      uncaughtException: productionCounts.uncaughtException + 1,
    });

    await productionBackend.stop();
    expect(listenerCounts()).toEqual(productionCounts);
  });

  it('leaves handlers installed and started plugins running after a failed start until stop', async () => {
    const pluginShutdown = jest.fn();
    const backend = createSpecializedBackend({ defaultServiceFactories });
    backend.add(
      createBackendPlugin({
        pluginId: 'healthy',
        register(reg) {
          reg.registerInit({
            deps: { lifecycle: coreServices.lifecycle },
            async init({ lifecycle }) {
              lifecycle.addShutdownHook(pluginShutdown);
            },
          });
        },
      }),
    );
    backend.add(
      createBackendPlugin({
        pluginId: 'broken',
        register(reg) {
          reg.registerInit({
            deps: {},
            async init() {
              throw new Error('boom');
            },
          });
        },
      }),
    );

    env.NODE_ENV = 'production';
    const beforeStart = listenerCounts();

    await expect(backend.start()).rejects.toBeInstanceOf(BackendStartupError);

    expect(pluginShutdown).not.toHaveBeenCalled();
    expect(listenerCounts()).toEqual({
      unhandledRejection: beforeStart.unhandledRejection + 1,
      uncaughtException: beforeStart.uncaughtException + 1,
    });

    await backend.stop();

    expect(pluginShutdown).toHaveBeenCalledTimes(1);
    expect(listenerCounts()).toEqual(beforeStart);
  });

  it('exits after an unhandled startup failure only when process error handlers are skipped', async () => {
    const testResult = await spawnFailedStart('test');
    expect(testResult).toEqual(
      expect.objectContaining({
        status: 1,
      }),
    );
    expect(testResult.stdout).not.toContain('STILL_ALIVE');
    expect(`${testResult.stdout}\n${testResult.stderr}`).toContain(
      'BackendStartupError',
    );

    const productionResult = await spawnFailedStart('production');
    expect(productionResult).toEqual(
      expect.objectContaining({
        status: 0,
      }),
    );
    expect(productionResult.stdout).toContain('STILL_ALIVE');
  });
});
