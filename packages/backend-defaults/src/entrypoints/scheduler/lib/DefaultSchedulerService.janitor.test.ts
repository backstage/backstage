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

import { PluginMetadataService } from '@backstage/backend-plugin-api';
import { TestDatabases, mockServices } from '@backstage/backend-test-utils';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';
import { Duration } from 'luxon';
import { DefaultSchedulerService } from './DefaultSchedulerService';
import { PluginTaskSchedulerJanitor } from './PluginTaskSchedulerJanitor';
import { createTestScopedSignal } from './__testUtils__/createTestScopedSignal';

jest.setTimeout(60_000);

const databases = TestDatabases.create({ ids: ['SQLITE_3'] });

describe('DefaultSchedulerService janitor lifecycle', () => {
  const env = process.env as Record<string, string | undefined>;
  const pluginMetadata = {
    getId: () => 'test',
  } satisfies PluginMetadataService;
  const testScopedSignal = createTestScopedSignal();
  let originalNodeEnv: string | undefined;
  let janitorStart: jest.SpiedFunction<PluginTaskSchedulerJanitor['start']>;
  let shutdownHooks: Array<() => Promise<void> | void>;

  beforeEach(() => {
    originalNodeEnv = env.NODE_ENV;
    janitorStart = jest.spyOn(PluginTaskSchedulerJanitor.prototype, 'start');
    shutdownHooks = [];
  });

  afterEach(async () => {
    for (const hook of shutdownHooks) {
      await hook();
    }
    if (originalNodeEnv === undefined) {
      delete env.NODE_ENV;
    } else {
      env.NODE_ENV = originalNodeEnv;
    }
    jest.restoreAllMocks();
  });

  async function createAndInitializeScheduler() {
    const knex = await databases.init('SQLITE_3');
    const rootLifecycle = mockServices.rootLifecycle.mock();
    rootLifecycle.addShutdownHook.mockImplementation(hook => {
      shutdownHooks.push(hook);
    });
    const scheduler = DefaultSchedulerService.create({
      database: mockServices.database({ knex }),
      logger: mockServices.logger.mock(),
      metrics: metricsServiceMock.mock(),
      rootLifecycle,
      httpRouter: mockServices.httpRouter.mock(),
      pluginMetadata,
    });

    await scheduler.scheduleTask({
      id: 'janitor-lifecycle',
      timeout: Duration.fromMillis(5000),
      frequency: Duration.fromMillis(5000),
      signal: testScopedSignal(),
      fn: async () => {},
    });

    return { rootLifecycle, scheduler };
  }

  it('does not start the janitor in the test environment', async () => {
    env.NODE_ENV = 'test';

    const { rootLifecycle } = await createAndInitializeScheduler();

    expect(janitorStart).not.toHaveBeenCalled();
    expect(rootLifecycle.addShutdownHook).toHaveBeenCalledTimes(1);
  });

  it('starts the janitor outside the test environment and aborts it on shutdown', async () => {
    env.NODE_ENV = 'production';

    const { rootLifecycle } = await createAndInitializeScheduler();

    expect(janitorStart).toHaveBeenCalledTimes(1);
    const abortSignal = janitorStart.mock.calls[0][0];
    expect(abortSignal).toBeInstanceOf(AbortSignal);
    expect(abortSignal?.aborted).toBe(false);
    expect(rootLifecycle.addShutdownHook).toHaveBeenCalledTimes(2);

    await rootLifecycle.addShutdownHook.mock.calls[1][0]();

    expect(abortSignal?.aborted).toBe(true);
  });
});
