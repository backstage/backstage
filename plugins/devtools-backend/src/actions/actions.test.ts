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
import { DiscoveryService } from '@backstage/backend-plugin-api';
import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { JsonObject } from '@backstage/types';
import { DevToolsBackendApi } from '../api';
import { createDevToolsActions } from '.';

const configInfo = {
  config: { app: { title: 'Test' }, catalog: { locations: [] } },
};
const info = {
  operatingSystem: 'host: Linux',
  resourceUtilization: 'Memory: 1/2MB',
  nodeJsVersion: 'v22.0.0',
  backstageVersion: '1.45.0',
  dependencies: [{ name: '@backstage/core', versions: '1.0.0' }],
};
const catalogTask = {
  taskId: 'refresh',
  pluginId: 'catalog',
  scope: 'global',
  settings: { version: 2, cadence: 'PT1M' },
  taskState: { status: 'idle' },
  workerState: { status: 'idle' },
};

const devToolsBackendApi = {
  listConfig: jest.fn().mockResolvedValue(configInfo),
  listInfo: jest.fn().mockResolvedValue(info),
} as unknown as DevToolsBackendApi;

function setup(options?: {
  deny?: boolean;
  plugins?: string[];
  discovery?: DiscoveryService;
}) {
  const actionsRegistry = actionsRegistryServiceMock();
  createDevToolsActions({
    devToolsBackendApi,
    auth: mockServices.auth(),
    config: mockServices.rootConfig({
      data: options?.plugins
        ? { devTools: { scheduledTasks: { plugins: options.plugins } } }
        : {},
    }),
    discovery: options?.discovery ?? mockServices.discovery(),
    permissions: options?.deny
      ? mockServices.permissions.mock({
          authorize: async () => [{ result: AuthorizeResult.DENY }],
        })
      : mockServices.permissions(),
    actionsRegistry,
  });
  return (id: string, input: JsonObject = {}) =>
    actionsRegistry.invoke({
      id: `test:${id}`,
      input,
      credentials: mockCredentials.user(),
    });
}

describe('createDevToolsActions', () => {
  const fetchSpy = jest.spyOn(global, 'fetch');

  afterEach(() => fetchSpy.mockReset());

  it('returns the config, optionally narrowed to a path', async () => {
    const invoke = setup();

    const validationError = Object.assign(new Error('Config is invalid'), {
      messages: ['app.title must be a string'],
    });
    jest.mocked(devToolsBackendApi.listConfig).mockResolvedValueOnce({
      config: configInfo.config,
      error: validationError,
    } as any);
    await expect(invoke('get-config')).resolves.toEqual({
      output: {
        config: configInfo.config,
        error: {
          name: 'Error',
          message: 'Config is invalid',
          messages: ['app.title must be a string'],
        },
      },
    });

    await expect(invoke('get-config')).resolves.toEqual({
      output: configInfo,
    });
    await expect(invoke('get-config', { path: 'app.title' })).resolves.toEqual({
      output: { config: 'Test' },
    });
    for (const path of ['app.missing', 'app.constructor', 'app.__proto__']) {
      await expect(invoke('get-config', { path })).rejects.toThrow(
        `No configuration found at path "${path}"`,
      );
    }
  });

  it('returns info', async () => {
    await expect(setup()('get-info')).resolves.toEqual({ output: info });
  });

  it('returns scheduled tasks and per-plugin errors', async () => {
    const json = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    fetchSpy.mockImplementation(async url => {
      if (String(url).includes('/catalog/')) {
        return json({ tasks: [catalogTask] });
      }
      if (String(url).includes('/search/')) {
        return json({ tasks: [{ ...catalogTask, scope: 'everywhere' }] });
      }
      return new Response('nope', { status: 404, statusText: 'Not Found' });
    });

    const result = await setup({ plugins: ['catalog', 'search', 'missing'] })(
      'get-scheduled-tasks',
    );

    expect(result.output).toEqual({
      tasks: [catalogTask],
      errors: expect.arrayContaining([
        { pluginId: 'missing', message: expect.stringContaining('404') },
        {
          pluginId: 'search',
          message: expect.stringContaining(
            'Unexpected scheduled tasks response format',
          ),
        },
      ]),
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:0/api/catalog/.backstage/scheduler/v1/tasks',
      {
        headers: { Authorization: expect.stringMatching(/^Bearer /) },
        signal: expect.any(AbortSignal),
      },
    );

    await expect(
      setup()('get-scheduled-tasks', { pluginIds: ['catalog'] }),
    ).resolves.toEqual({ output: { tasks: [catalogTask], errors: [] } });
    await expect(setup()('get-scheduled-tasks')).rejects.toThrow(
      'No plugin IDs were given',
    );
  });

  it('reports plugins that stall at any step and still returns the others', async () => {
    // Shorten the per-plugin timeout so the test runs quickly
    const timeoutSpy = jest
      .spyOn(AbortSignal, 'timeout')
      .mockImplementation(() => {
        const controller = new AbortController();
        setTimeout(
          () => controller.abort(new DOMException('Timed out', 'TimeoutError')),
          20,
        );
        return controller.signal;
      });
    const onAbort = (signal: AbortSignal, fn: () => void) =>
      signal.addEventListener('abort', fn, { once: true });

    fetchSpy.mockImplementation(async (url, init) => {
      const signal = init!.signal!;
      if (String(url).includes('/catalog/')) {
        return new Response(JSON.stringify({ tasks: [catalogTask] }), {
          status: 200,
        });
      }
      if (String(url).includes('/search/')) {
        // Never responds
        return new Promise<Response>((_, reject) =>
          onAbort(signal, () => reject(signal.reason)),
        );
      }
      // Responds with headers but never finishes the body
      const body = new ReadableStream({
        start(controller) {
          onAbort(signal, () => controller.error(signal.reason));
        },
      });
      return new Response(body, { status: 200 });
    });

    // The URL lookup for "events" never finishes
    const discovery = mockServices.discovery();
    const getBaseUrl = discovery.getBaseUrl.bind(discovery);
    discovery.getBaseUrl = async pluginId =>
      pluginId === 'events'
        ? new Promise<string>(() => {})
        : getBaseUrl(pluginId);

    const result = await setup({
      plugins: ['catalog', 'search', 'todo', 'events'],
      discovery,
    })('get-scheduled-tasks');

    expect(result.output).toEqual({
      tasks: [catalogTask],
      errors: expect.arrayContaining([
        { pluginId: 'search', message: expect.stringContaining('Timed out') },
        { pluginId: 'todo', message: expect.stringContaining('Timed out') },
        { pluginId: 'events', message: expect.stringContaining('Timed out') },
      ]),
    });
    expect((result.output as { errors: unknown[] }).errors).toHaveLength(3);
    timeoutSpy.mockRestore();
  });

  it('rejects every action when permission is denied', async () => {
    const invoke = setup({ deny: true, plugins: ['catalog'] });
    for (const id of ['get-config', 'get-info', 'get-scheduled-tasks']) {
      await expect(invoke(id)).rejects.toThrow('Unauthorized');
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
