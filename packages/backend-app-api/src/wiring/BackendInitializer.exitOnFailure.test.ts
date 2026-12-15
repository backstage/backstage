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

import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import { BackendInitializer } from './BackendInitializer';
import { BackendStartupError } from './BackendStartupError';

const baseFactories = [
  mockServices.rootLifecycle.factory(),
  mockServices.lifecycle.factory(),
  mockServices.rootLogger.factory(),
  mockServices.logger.factory(),
];

function createFailingBackend(pluginShutdown: jest.Mock) {
  const backend = new BackendInitializer(baseFactories);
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
  return backend;
}

describe('BackendInitializer exitOnFailure', () => {
  let originalNodeEnv: string | undefined;
  let originalExitCode: string | number | null | undefined;

  beforeEach(() => {
    originalNodeEnv = process.env.NODE_ENV;
    originalExitCode = process.exitCode;
    process.env.NODE_ENV = 'production';
  });

  afterEach(() => {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
    process.exitCode = originalExitCode;
    jest.restoreAllMocks();
  });

  it('stops the backend and sets a failure status when opted in', async () => {
    const pluginShutdown = jest.fn();
    const backend = createFailingBackend(pluginShutdown);
    const unhandledRejectionHandlers = process.listeners('unhandledRejection');
    const uncaughtExceptionHandlers = process.listeners('uncaughtException');
    const stop = jest.spyOn(backend, 'stop');

    await expect(backend.start({ exitOnFailure: true })).rejects.toBeInstanceOf(
      BackendStartupError,
    );

    expect(stop).toHaveBeenCalledTimes(1);
    expect(pluginShutdown).toHaveBeenCalledTimes(1);
    expect(process.exitCode).toBe(1);
    expect(process.listeners('unhandledRejection')).toEqual(
      unhandledRejectionHandlers,
    );
    expect(process.listeners('uncaughtException')).toEqual(
      uncaughtExceptionHandlers,
    );
  });

  it('preserves the default behavior when the option is omitted', async () => {
    const backend = createFailingBackend(jest.fn());
    const unhandledRejectionHandlers = process.listeners('unhandledRejection');
    const uncaughtExceptionHandlers = process.listeners('uncaughtException');

    try {
      await expect(backend.start()).rejects.toBeInstanceOf(BackendStartupError);
      expect(process.exitCode).toBe(originalExitCode);
      expect(process.listeners('unhandledRejection')).toHaveLength(
        unhandledRejectionHandlers.length + 1,
      );
      expect(process.listeners('uncaughtException')).toHaveLength(
        uncaughtExceptionHandlers.length + 1,
      );
    } finally {
      await backend.stop();
    }

    expect(process.listeners('unhandledRejection')).toEqual(
      unhandledRejectionHandlers,
    );
    expect(process.listeners('uncaughtException')).toEqual(
      uncaughtExceptionHandlers,
    );
  });
});
