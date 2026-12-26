/*
 * Copyright 2024 The Backstage Authors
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

import { mockServices, TestCaches } from '@backstage/backend-test-utils';
import KeyvRedis, { createCluster } from '@keyv/redis';
import KeyvValkey from '@keyv/valkey';
import KeyvMemcache from '@keyv/memcache';
import { Cluster as ValkeyCluster } from 'iovalkey';
import { createServer, Socket } from 'node:net';
import { CacheManager } from './CacheManager';

// This test is in a separate file because the main test file uses other mocking
// that might interfere with this one.

// Contrived code because it's hard to spy on a default export
jest.mock('@keyv/redis', () => {
  const Actual = jest.requireActual('@keyv/redis');
  const DefaultConstructor = Actual.default;
  return {
    ...Actual,
    __esModule: true,
    default: jest.fn((...args: any[]) => new DefaultConstructor(...args)),
    createCluster: jest.fn(),
  };
});
jest.mock('@keyv/valkey', () => {
  const Actual = jest.requireActual('@keyv/valkey');
  const DefaultConstructor = Actual.default;
  return {
    ...Actual,
    __esModule: true,
    default: jest.fn((...args: any[]) => new DefaultConstructor(...args)),
  };
});
jest.mock('iovalkey', () => {
  const Actual = jest.requireActual('iovalkey');
  return {
    ...Actual,
    Cluster: jest.fn(),
  };
});
jest.mock('@keyv/memcache', () => {
  const Actual = jest.requireActual('@keyv/memcache');
  const DefaultConstructor = Actual.default;
  return {
    ...Actual,
    __esModule: true,
    default: jest.fn((...args: any[]) => new DefaultConstructor(...args)),
  };
});

jest.setTimeout(60_000);

const caches = TestCaches.create();

describe.each(caches.eachSupportedId())(
  'CacheManager integration, %p',
  cacheId => {
    afterEach(jest.clearAllMocks);

    it('only creates one underlying connection per plugin', async () => {
      const { store, connection } = await caches.init(cacheId);

      const manager = CacheManager.fromConfig(
        mockServices.rootConfig({
          data: { backend: { cache: { store, connection } } },
        }),
      );

      manager.forPlugin('p1');
      manager.forPlugin('p1').withOptions({ defaultTtl: 200 });
      manager.forPlugin('p2');
      manager.forPlugin('p3').withOptions({});

      if (store === 'redis') {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(KeyvRedis).toHaveBeenCalledTimes(3);
      } else if (store === 'memcache') {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(KeyvMemcache).toHaveBeenCalledTimes(3);
      } else if (store === 'valkey') {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(KeyvValkey).toHaveBeenCalledTimes(3);
      }
    });

    it('interacts correctly with store', async () => {
      const { store, connection } = await caches.init(cacheId);

      const manager = CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: { cache: { store, connection } },
          },
        }),
      );

      const plugin1 = manager.forPlugin('p1');
      const plugin2a = manager.forPlugin('p2');
      const plugin2b = manager
        .forPlugin('p2')
        .withOptions({ defaultTtl: 2000 });

      await plugin1.set('a', 'plugin1');
      await plugin2a.set('a', 'plugin2a');
      await plugin2b.set('a', 'plugin2b');

      await expect(plugin1.get('a')).resolves.toBe('plugin1');
      await expect(plugin2a.get('a')).resolves.toBe('plugin2b');
      await expect(plugin2b.get('a')).resolves.toBe('plugin2b');
    });

    it('isolates the same key across plugins when a prefix is configured', async () => {
      const { store, connection } = await caches.init(cacheId);

      const manager = CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: {
              cache: {
                store,
                connection,
                valkey: { client: { keyPrefix: 'vk:' } },
                redis: { client: { namespace: 'rd' } },
              },
            },
          },
        }),
      );

      const pluginA = manager.forPlugin('plugin-a');
      const pluginB = manager.forPlugin('plugin-b');

      await pluginA.set('shared', 'from-a');
      await pluginB.set('shared', 'from-b');

      await expect(pluginA.get('shared')).resolves.toBe('from-a');
      await expect(pluginB.get('shared')).resolves.toBe('from-b');
    });
  },
);

it('supports both milliseconds and human durations throughout', async () => {
  let now = Date.now();
  const dateNow = jest.spyOn(Date, 'now').mockImplementation(() => now);

  try {
    for (const defaultTtl of [200, { milliseconds: 200 }]) {
      const manager = CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: {
              cache: {
                store: 'memory',
                defaultTtl,
              },
            },
          },
        }),
      ).forPlugin('p');

      const defaultClient = manager;
      const numberOverrideClient = manager.withOptions({ defaultTtl: 400 });
      const durationOverrideClient = manager.withOptions({
        defaultTtl: { milliseconds: 400 },
      });

      await defaultClient.set('a', 'x');
      await defaultClient.set('b', 'x');
      await numberOverrideClient.set('c', 'x');
      await durationOverrideClient.set('d', 'x');
      await defaultClient.set('e', 'x', { ttl: 400 });
      await defaultClient.set('f', 'x', { ttl: { milliseconds: 400 } });

      await expect(defaultClient.get('a')).resolves.toBe('x');
      await expect(defaultClient.get('b')).resolves.toBe('x');
      await expect(defaultClient.get('c')).resolves.toBe('x');
      await expect(defaultClient.get('d')).resolves.toBe('x');
      await expect(defaultClient.get('e')).resolves.toBe('x');
      await expect(defaultClient.get('f')).resolves.toBe('x');

      now += 250;

      await expect(defaultClient.get('a')).resolves.toBeUndefined();
      await expect(defaultClient.get('b')).resolves.toBeUndefined();
      await expect(defaultClient.get('c')).resolves.toBe('x');
      await expect(defaultClient.get('d')).resolves.toBe('x');
      await expect(defaultClient.get('e')).resolves.toBe('x');
      await expect(defaultClient.get('f')).resolves.toBe('x');

      now += 200;

      await expect(defaultClient.get('a')).resolves.toBeUndefined();
      await expect(defaultClient.get('b')).resolves.toBeUndefined();
      await expect(defaultClient.get('c')).resolves.toBeUndefined();
      await expect(defaultClient.get('d')).resolves.toBeUndefined();
      await expect(defaultClient.get('e')).resolves.toBeUndefined();
      await expect(defaultClient.get('f')).resolves.toBeUndefined();
    }
  } finally {
    dateNow.mockRestore();
  }
});

it('rejects invalid defaultTtl', () => {
  expect(() =>
    CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'memory',
            },
          },
        },
      }),
    ),
  ).not.toThrow();

  expect(() =>
    CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'memory',
              defaultTtl: 'hello',
            },
          },
        },
      }),
    ),
  ).toThrow(/Invalid duration 'hello' in config/);
});

describe('CacheManager store options', () => {
  afterEach(async () => {
    // Valkey clients connect as soon as they are created, and keep trying to
    // reconnect after the test file is done unless they are closed
    const stores = jest.mocked(KeyvValkey).mock.results.map(r => r.value);
    await Promise.all(stores.map(store => store?.disconnect()));
    jest.clearAllMocks();
  });

  it('uses default options when no store-specific config exists', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: 'redis://localhost:6379',
            },
          },
        },
      }),
    );

    manager.forPlugin('p1');

    expect(KeyvRedis).toHaveBeenCalledWith('redis://localhost:6379', {
      keyPrefixSeparator: ':',
    });
  });

  it('defaults to non-clustered mode when cluster config is missing root nodes', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: 'redis://localhost:6379',
              redis: {
                cluster: {},
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(KeyvRedis).toHaveBeenCalledWith('redis://localhost:6379', {
      keyPrefixSeparator: ':',
    });
  });

  it('uses cluster config when present', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: 'redis://localhost:6379',
              redis: {
                cluster: {
                  rootNodes: [{ url: 'redis://localhost:6379' }],
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(createCluster).toHaveBeenCalledWith({
      rootNodes: [{ url: 'redis://localhost:6379' }],
      defaults: undefined,
    });
  });

  it('respects client config for non-clustered mode', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: 'redis://localhost:6379',
              redis: {
                client: {
                  keyPrefixSeparator: '!',
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(KeyvRedis).toHaveBeenCalledWith('redis://localhost:6379', {
      keyPrefixSeparator: '!',
    });
  });

  it('accepts client config for clustered mode', () => {
    const clusterInstance = { fake: 'cluster' };
    (createCluster as jest.Mock).mockReturnValue(clusterInstance);

    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: 'redis://localhost:6379',
              redis: {
                client: {
                  keyPrefixSeparator: '!',
                },
                cluster: {
                  rootNodes: [{ url: 'redis://localhost:6379' }],
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(KeyvRedis).toHaveBeenCalledWith(clusterInstance, {
      keyPrefixSeparator: '!',
    });
  });

  it('uses iovalkey Cluster for valkey cluster mode', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'valkey',
              connection: 'redis://localhost:6379',
              valkey: {
                cluster: {
                  rootNodes: [
                    { host: 'localhost', port: 6379 },
                    { host: 'localhost', port: 6380 },
                  ],
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(ValkeyCluster).toHaveBeenCalledWith(
      [
        { host: 'localhost', port: 6379 },
        { host: 'localhost', port: 6380 },
      ],
      {
        redisOptions: undefined,
        enableReadyCheck: undefined,
        enableOfflineQueue: undefined,
        scaleReads: undefined,
        maxRedirections: undefined,
        lazyConnect: undefined,
      },
    );
    expect(KeyvValkey).toHaveBeenCalledWith(expect.any(Object), {
      keyPrefix: undefined,
      useRedisSets: false,
    });
  });

  it('passes valkey cluster options from config', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'valkey',
              connection: 'redis://localhost:6379',
              valkey: {
                client: { keyPrefix: 'my-app:' },
                cluster: {
                  rootNodes: [{ host: 'localhost', port: 6379 }],
                  useReplicas: true,
                  maxCommandRedirections: 5,
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(ValkeyCluster).toHaveBeenCalledWith(
      [{ host: 'localhost', port: 6379 }],
      {
        redisOptions: undefined,
        enableReadyCheck: undefined,
        enableOfflineQueue: undefined,
        scaleReads: 'slave',
        maxRedirections: 5,
        lazyConnect: undefined,
      },
    );
    expect(KeyvValkey).toHaveBeenCalledWith(expect.any(Object), {
      keyPrefix: 'my-app:',
      useRedisSets: false,
    });
  });

  it('passes cluster-level valkey client options through to the cluster client', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'valkey',
              connection: 'redis://localhost:6379',
              valkey: {
                cluster: {
                  rootNodes: [
                    'redis://user:pass@localhost:6379',
                    'redis://user:pass@localhost:6380',
                  ],
                  enableReadyCheck: false,
                  enableOfflineQueue: false,
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(ValkeyCluster).toHaveBeenCalledWith(
      ['redis://user:pass@localhost:6379', 'redis://user:pass@localhost:6380'],
      {
        redisOptions: undefined,
        enableReadyCheck: false,
        enableOfflineQueue: false,
        scaleReads: undefined,
        maxRedirections: undefined,
        lazyConnect: undefined,
      },
    );
  });

  it('defaults to non-clustered valkey when cluster config is missing root nodes', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'valkey',
              connection: 'redis://localhost:6379',
              valkey: {
                cluster: {},
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(ValkeyCluster).not.toHaveBeenCalled();
    expect(KeyvValkey).toHaveBeenCalledWith('redis://localhost:6379', {
      keyPrefix: undefined,
      useRedisSets: false,
    });
  });

  it('does not let client options turn redis sets back on for valkey', () => {
    // The config schema only passes on keyPrefix, so this goes through the
    // constructor, which accepts the full client option type
    const storeOptions = {
      type: 'valkey' as const,
      client: { keyPrefix: 'my-app:', useRedisSets: true },
    };

    new CacheManager(
      'valkey',
      'redis://localhost:6379',
      undefined,
      undefined,
      undefined,
      storeOptions,
    ).forPlugin('p1');

    expect(ValkeyCluster).not.toHaveBeenCalled();
    expect(KeyvValkey).toHaveBeenLastCalledWith('redis://localhost:6379', {
      keyPrefix: 'my-app:',
      useRedisSets: false,
    });

    new CacheManager(
      'valkey',
      'redis://localhost:6379',
      undefined,
      undefined,
      undefined,
      {
        ...storeOptions,
        cluster: { rootNodes: [{ host: 'localhost', port: 6379 }] },
      },
    ).forPlugin('p1');

    expect(ValkeyCluster).toHaveBeenCalledTimes(1);
    expect(KeyvValkey).toHaveBeenLastCalledWith(expect.any(Object), {
      keyPrefix: 'my-app:',
      useRedisSets: false,
    });
    expect(storeOptions.client.useRedisSets).toBe(true);
  });

  it('correctly applies namespace configuration to redis and valkey stores', () => {
    const testCases = [
      {
        store: 'redis',
        client: {
          namespace: 'my-app',
          keyPrefixSeparator: ':',
        },
      },
      { store: 'valkey', client: { keyPrefix: 'my-app:' } },
    ];

    testCases.forEach(({ store, client }) => {
      const manager = CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: {
              cache: {
                store,
                connection: 'redis://localhost:6379',
                [store]: {
                  client,
                },
              },
            },
          },
        }),
      );

      manager.forPlugin('testPlugin');

      if (store === 'redis') {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(KeyvRedis).toHaveBeenCalledWith(
          'redis://localhost:6379',
          client,
        );
      } else if (store === 'valkey') {
        // eslint-disable-next-line jest/no-conditional-expect
        expect(KeyvValkey).toHaveBeenCalledWith('redis://localhost:6379', {
          ...client,
          useRedisSets: false,
        });
      }
    });
  });

  it('falls back to pluginId when no namespace is configured', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: 'redis://localhost:6379',
            },
          },
        },
      }),
    );

    manager.forPlugin('testPlugin');

    expect(KeyvRedis).toHaveBeenCalledWith('redis://localhost:6379', {
      keyPrefixSeparator: ':',
    });
  });

  it('passes connection object directly to Redis client in non-clustered mode', () => {
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: {
                url: 'redis://localhost:6379',
                pingInterval: 15000,
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(KeyvRedis).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'redis://localhost:6379',
        pingInterval: 15000,
      }),
      expect.objectContaining({ keyPrefixSeparator: ':' }),
    );
  });

  it('merges connection object into cluster defaults when configured', () => {
    const clusterInstance = { fake: 'cluster' };
    (createCluster as jest.Mock).mockReturnValue(clusterInstance);

    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: {
                url: 'redis://localhost:6379',
                pingInterval: 10000,
              },
              redis: {
                cluster: {
                  rootNodes: [{ url: 'redis://localhost:6379' }],
                  defaults: { password: 'secret' },
                },
              },
            },
          },
        },
      }),
    );
    manager.forPlugin('p1');

    expect(createCluster).toHaveBeenCalledWith(
      expect.objectContaining({
        rootNodes: [{ url: 'redis://localhost:6379' }],
        defaults: expect.objectContaining({
          password: 'secret',
          pingInterval: 10000,
        }),
      }),
    );
    expect(createCluster).toHaveBeenCalledWith(
      expect.objectContaining({
        defaults: expect.not.objectContaining({ url: expect.anything() }),
      }),
    );
    expect(KeyvRedis).toHaveBeenCalledWith(
      clusterInstance,
      expect.objectContaining({ keyPrefixSeparator: ':' }),
    );
  });

  it('rejects connection object without a url', () => {
    expect(() =>
      CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: {
              cache: {
                store: 'redis',
                connection: { pingInterval: 15000 },
              },
            },
          },
        }),
      ),
    ).toThrow(
      "backend.cache.connection object must include a non-empty 'url' string",
    );
  });

  it('rejects connection object with empty url', () => {
    expect(() =>
      CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: {
              cache: {
                store: 'redis',
                connection: { url: '' },
              },
            },
          },
        }),
      ),
    ).toThrow(
      "backend.cache.connection object must include a non-empty 'url' string",
    );
  });

  it('rejects connection as an array', () => {
    expect(() =>
      CacheManager.fromConfig(
        mockServices.rootConfig({
          data: {
            backend: {
              cache: {
                store: 'redis',
                connection: ['redis://localhost:6379'],
              },
            },
          },
        }),
      ),
    ).toThrow('backend.cache.connection must be a string or object');
  });

  it.each(['valkey', 'memcache', 'memory'])(
    'rejects connection object for non-redis store %s',
    store => {
      expect(() =>
        CacheManager.fromConfig(
          mockServices.rootConfig({
            data: {
              backend: {
                cache: {
                  store,
                  connection: {
                    url: 'redis://localhost:6379',
                    pingInterval: 15000,
                  },
                },
              },
            },
          }),
        ),
      ).toThrow(
        "backend.cache.connection object form is only supported when backend.cache.store is 'redis'",
      );
    },
  );

  describe('Namespace construction', () => {
    it('returns pluginId when no store options are provided', () => {
      const result = (CacheManager as any).constructNamespace(
        'testPlugin',
        undefined,
      );
      expect(result).toBe('testPlugin');
    });

    it.each([
      {
        type: 'redis',
        field: 'namespace',
        client: { keyPrefixSeparator: ':' },
      },
      { type: 'valkey', field: 'keyPrefix', client: {} },
    ])(
      'returns pluginId when store options have no $field for $type',
      ({ type, client }) => {
        const storeOptions = {
          type,
          client,
        };
        const result = (CacheManager as any).constructNamespace(
          'testPlugin',
          storeOptions,
        );
        expect(result).toBe('testPlugin');
      },
    );

    it('combines namespace and pluginId with default separator for redis', () => {
      const storeOptions = {
        type: 'redis',
        client: {
          namespace: 'my-app',
          keyPrefixSeparator: ':',
        },
      };
      const result = (CacheManager as any).constructNamespace(
        'testPlugin',
        storeOptions,
      );
      expect(result).toBe('my-app:testPlugin');
    });

    it('combines namespace and pluginId with custom separator for redis', () => {
      const storeOptions = {
        type: 'redis',
        client: {
          namespace: 'my-app',
          keyPrefixSeparator: '-',
        },
      };
      const result = (CacheManager as any).constructNamespace(
        'testPlugin',
        storeOptions,
      );
      expect(result).toBe('my-app-testPlugin');
    });

    it('uses default separator when keyPrefixSeparator is not provided for redis', () => {
      const storeOptions = {
        type: 'redis',
        client: {
          namespace: 'my-app',
        },
      };
      const result = (CacheManager as any).constructNamespace(
        'testPlugin',
        storeOptions,
      );
      expect(result).toBe('my-app:testPlugin');
    });

    it('uses keyPrefix for valkey', () => {
      const storeOptions = {
        type: 'valkey',
        client: {
          keyPrefix: 'my-app:',
        },
      };
      const result = (CacheManager as any).constructNamespace(
        'testPlugin',
        storeOptions,
      );
      expect(result).toBe('my-app:testPlugin');
    });

    it('handles empty namespace by falling back to pluginId', () => {
      const storeOptions = {
        client: {
          namespace: '',
          keyPrefixSeparator: ':',
        },
      };
      const result = (CacheManager as any).constructNamespace(
        'testPlugin',
        storeOptions,
      );
      expect(result).toBe('testPlugin');
    });
  });
});

describe('CacheManager redis reconnection', () => {
  it('reconnects after the redis connection drops', async () => {
    // A minimal redis protocol server: GET returns nil, everything else OK
    const sockets = new Set<Socket>();
    const server = createServer(socket => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
      socket.on('error', () => {});
      socket.on('data', data => {
        for (const command of data.toString().split('*').filter(Boolean)) {
          const name = (command.split('\r\n')[2] ?? '').toUpperCase();
          socket.write(name === 'GET' ? '$-1\r\n' : '+OK\r\n');
        }
      });
    });
    await new Promise<void>(resolve => server.listen(0, resolve));
    const { port } = server.address() as { port: number };

    const errors: Error[] = [];
    const manager = CacheManager.fromConfig(
      mockServices.rootConfig({
        data: {
          backend: {
            cache: {
              store: 'redis',
              connection: `redis://127.0.0.1:${port}`,
            },
          },
        },
      }),
      { onError: err => errors.push(err) },
    );
    const cache = manager.forPlugin('p1');
    const store = jest.mocked(KeyvRedis).mock.results.at(-1)?.value;

    try {
      await expect(cache.get('key')).resolves.toBeUndefined();

      // Without an error listener on the client, it never becomes ready again
      let timeout: NodeJS.Timeout | undefined;
      const reconnected = new Promise((resolve, reject) => {
        store.client.once('ready', resolve);
        timeout = setTimeout(
          () => reject(new Error('Client did not reconnect')),
          10_000,
        );
      }).finally(() => clearTimeout(timeout));
      for (const socket of sockets) {
        socket.destroy();
      }
      await reconnected;

      await expect(cache.get('key')).resolves.toBeUndefined();
      expect(store.client.isReady).toBe(true);
      expect(errors.length).toBeGreaterThan(0);
    } finally {
      // Force, since a graceful quit waits forever on a client that is not ready
      await store.disconnect(true);
      for (const socket of sockets) {
        socket.destroy();
      }
      server.close();
    }
  });
});
