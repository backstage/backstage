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

import { runBackend } from './runBackend';
import spawn from 'cross-spawn';
import { EventEmitter } from 'node:events';
import { watch } from 'chokidar';

// Mock external dependencies
jest.mock('chokidar', () => ({
  watch: jest.fn(() => ({
    on: jest.fn().mockReturnThis(),
    add: jest.fn(),
    close: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock('cross-spawn', () => jest.fn());

jest.mock('../ipc', () => ({
  IpcServer: jest.fn().mockImplementation(() => ({
    addChild: jest.fn(),
  })),
  ServerDataStore: {
    bind: jest.fn(),
  },
}));

const mockStartEmbeddedDb = jest.fn();

jest.mock('./startEmbeddedDb', () => ({
  readDatabaseConfig: jest.fn().mockResolvedValue({ immediateInterrupt: true }),
  startEmbeddedDb: (...args: any[]) => mockStartEmbeddedDb(...args),
}));

describe('runBackend', () => {
  let originalEnv: NodeJS.ProcessEnv;
  let originalPlatform: string;
  const mockSpawn = spawn as jest.MockedFunction<typeof spawn>;

  beforeEach(() => {
    // Use fake timers to control debounce
    jest.useFakeTimers();

    mockSpawn.mockReset();
    mockSpawn.mockImplementation(
      () =>
        ({
          on: jest.fn().mockReturnThis(),
          once: jest.fn().mockReturnThis(),
          kill: jest.fn(),
          killed: false,
          exitCode: null,
          signalCode: null,
          pid: 54321,
        } as unknown as ReturnType<typeof spawn>),
    );

    // Save original environment
    originalEnv = { ...process.env };
    process.env = { NODE_ENV: 'test' };
    originalPlatform = process.platform;

    // Mock process.stdin.on to prevent actual stdin reading
    jest.spyOn(process.stdin, 'on').mockReturnValue(process.stdin);

    // Mock process.once to prevent actual signal handling
    jest.spyOn(process, 'once').mockReturnValue(process);

    mockStartEmbeddedDb.mockReset();
    mockStartEmbeddedDb.mockResolvedValue({ immediateInterrupt: true });
  });

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv;
    Object.defineProperty(process, 'platform', {
      value: originalPlatform,
    });

    jest.restoreAllMocks();
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('cancels startup and scheduled restarts on interrupt before a backend is spawned', async () => {
    mockStartEmbeddedDb.mockImplementationOnce(() => new Promise(() => {}));
    const starting = runBackend({ entry: 'src/index' });
    const interrupt = (process.once as jest.Mock).mock.calls.find(
      ([event]) => event === 'SIGINT',
    )![1];
    interrupt();
    const waitForExit = await starting;
    await waitForExit();
    await jest.advanceTimersByTimeAsync(100);
    expect(mockStartEmbeddedDb.mock.calls[0][0].signal.aborted).toBe(true);
    expect(mockSpawn).not.toHaveBeenCalled();

    (process.once as jest.Mock).mockClear();
    mockStartEmbeddedDb.mockResolvedValueOnce(undefined);
    const waitForScheduledExit = await runBackend({ entry: 'src/index' });
    (process.once as jest.Mock).mock.calls.find(
      ([event]) => event === 'SIGINT',
    )![1]();
    await waitForScheduledExit();
    await jest.advanceTimersByTimeAsync(100);
    expect(mockSpawn).not.toHaveBeenCalled();
  });

  it('shares the Windows console and interrupts the backend directly', async () => {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    const waitForExit = await runBackend({ entry: 'src/index' });
    await jest.advanceTimersByTimeAsync(100);
    expect(mockSpawn.mock.calls[0][2]?.detached).toBe(false);
    const child = mockSpawn.mock.results[0].value;
    (process.once as jest.Mock).mock.calls.find(
      ([event]) => event === 'SIGINT',
    )![1]();
    await waitForExit();
    expect(child.kill).toHaveBeenCalledWith('SIGKILL');
  });

  it('coalesces Enter and file changes into one graceful restart', async () => {
    Object.defineProperty(process, 'platform', { value: 'linux' });
    const kill = jest.spyOn(process, 'kill').mockReturnValue(true);
    const children: Array<
      EventEmitter & {
        pid: number;
        exitCode: number | null;
        signalCode: NodeJS.Signals | null;
        connected: boolean;
        send: jest.Mock;
      }
    > = [];
    mockSpawn.mockImplementation(() => {
      const backend = Object.assign(new EventEmitter(), {
        pid: 12345 + children.length,
        exitCode: null,
        signalCode: null,
        connected: true,
        send: jest.fn(),
      });
      children.push(backend);
      return backend as unknown as ReturnType<typeof spawn>;
    });
    const waitForExit = await runBackend({ entry: 'src/index' });
    const input = (process.stdin.on as jest.Mock).mock.calls.find(
      ([event]) => event === 'data',
    )![1];
    const change = (watch as jest.Mock).mock.results[0].value.on.mock
      .calls[0][1];
    await jest.advanceTimersByTimeAsync(100);
    input(Buffer.from('\r\n\n'));
    await jest.advanceTimersByTimeAsync(100);
    expect(children[0].send).toHaveBeenCalledWith(
      { type: '@backstage/cli/channel/shutdown' },
      expect.any(Function),
    );
    input(Buffer.from('\n'));
    change('change', 'src/index.ts');
    expect(children[0].send).toHaveBeenCalledTimes(1);
    expect(kill).not.toHaveBeenCalled();
    children[0].exitCode = 0;
    children[0].emit('exit', 0, null);
    children[0].emit('close', 0, null);
    await jest.advanceTimersByTimeAsync(100);
    expect(children).toHaveLength(2);
    expect(children[1].send).not.toHaveBeenCalled();
    (process.once as jest.Mock).mock.calls.find(
      ([event]) => event === 'SIGINT',
    )![1]();
    await waitForExit();
  });

  it.each(['before', 'after'])(
    'finishes an in-flight restart when SIGTERM arrives %s backend exit',
    async timing => {
      Object.defineProperty(process, 'platform', { value: 'darwin' });
      const error = Object.assign(new Error('operation not permitted'), {
        code: 'EPERM',
      });
      jest.spyOn(process, 'kill').mockImplementation(() => {
        throw error;
      });
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const close = jest.fn();
      mockStartEmbeddedDb.mockResolvedValue({
        immediateInterrupt: true,
        embeddedDb: { configOverride: {}, close },
      });
      const backend = Object.assign(new EventEmitter(), {
        pid: 12345,
        exitCode: null as number | null,
        signalCode: null,
        connected: true,
        send: jest.fn(),
      });
      mockSpawn.mockReturnValueOnce(
        backend as unknown as ReturnType<typeof spawn>,
      );
      const waitForExit = await runBackend({ entry: 'src/index' });
      await jest.advanceTimersByTimeAsync(100);
      const change = (watch as jest.Mock).mock.results[0].value.on.mock
        .calls[0][1];
      change('change', 'src/index.ts');
      await jest.advanceTimersByTimeAsync(100);
      expect(backend.send).toHaveBeenCalledTimes(1);

      const terminate = (process.once as jest.Mock).mock.calls.find(
        ([event]) => event === 'SIGTERM',
      )![1];
      if (timing === 'before') terminate();
      backend.exitCode = 0;
      backend.emit('exit', 0, null);
      if (timing === 'after') terminate();
      expect(backend.send).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(0);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('12345'),
        error,
      );
      expect(mockStartEmbeddedDb.mock.calls[0][0].signal.aborted).toBe(false);
      backend.emit('close', 0, null);
      await waitForExit();
      expect(mockStartEmbeddedDb.mock.calls[0][0].signal.aborted).toBe(true);
      expect(mockSpawn).toHaveBeenCalledTimes(1);
    },
  );

  it('does not signal a collected group after its ID could have been reused', async () => {
    Object.defineProperty(process, 'platform', { value: 'linux' });
    const kill = jest.spyOn(process, 'kill').mockReturnValue(true);
    for (const action of ['interrupt', 'restart', 'send-error']) {
      (process.once as jest.Mock).mockClear();
      (process.stdin.on as jest.Mock).mockClear();
      kill.mockClear();
      const backend = Object.assign(new EventEmitter(), {
        pid: 12345,
        exitCode: null as number | null,
        signalCode: null as NodeJS.Signals | null,
        connected: true,
        send: jest.fn(),
      });
      mockSpawn.mockReturnValueOnce(
        backend as unknown as ReturnType<typeof spawn>,
      );
      const waitForExit = await runBackend({ entry: 'src/index' });
      await jest.advanceTimersByTimeAsync(100);
      const input = (process.stdin.on as jest.Mock).mock.calls.find(
        ([event]) => event === 'data',
      )![1];
      const interrupt = (process.once as jest.Mock).mock.calls.find(
        ([event]) => event === 'SIGINT',
      )![1];
      if (action === 'send-error') {
        input(Buffer.from('\n'));
        await jest.advanceTimersByTimeAsync(100);
      }
      backend.signalCode = 'SIGKILL';
      backend.connected = false;
      backend.emit('exit', null, 'SIGKILL');
      expect(kill).toHaveBeenCalledTimes(1);
      expect(kill).toHaveBeenCalledWith(-12345, 'SIGKILL');
      // From this point, the numeric group ID may belong to an unrelated process.
      kill.mockClear();
      if (action === 'interrupt') {
        interrupt();
      } else if (action === 'restart') {
        input(Buffer.from('\n'));
        await jest.advanceTimersByTimeAsync(100);
      } else {
        backend.send.mock.calls[0][1](new Error('late IPC failure'));
      }
      expect(kill).not.toHaveBeenCalled();
      interrupt();
      await waitForExit();
      await jest.advanceTimersByTimeAsync(100);
    }
  });

  describe('embedded-postgres support', () => {
    it('should inject config override from startEmbeddedDb when it returns a result', async () => {
      mockStartEmbeddedDb.mockResolvedValue({
        immediateInterrupt: true,
        embeddedDb: {
          configOverride: {
            client: 'pg',
            connection: {
              host: 'localhost',
              user: 'postgres',
              password: 'password',
              port: 5555,
            },
          },
          close: jest.fn(),
        },
      });

      process.env.APP_CONFIG_backend_database = JSON.stringify({
        client: 'embedded-postgres',
        prefix: 'dev_',
        connection: { ssl: false, application_name: null },
      });
      process.env.APP_CONFIG_backend_baseUrl = 'http://localhost:7007';
      runBackend({ entry: 'src/index' });
      await jest.advanceTimersByTimeAsync(100);

      expect(mockStartEmbeddedDb).toHaveBeenCalledWith({
        configPaths: undefined,
        targetDir: undefined,
        signal: expect.any(AbortSignal),
      });
      expect(mockSpawn.mock.calls[0][1]).not.toContain('--no-node-snapshot');
      const spawnEnv = mockSpawn.mock.calls[0][2]?.env as Record<
        string,
        string
      >;
      expect(spawnEnv.APP_CONFIG_backend_baseUrl).toBe('http://localhost:7007');
      const injected = JSON.parse(spawnEnv.APP_CONFIG_backend_database);
      expect(injected).toEqual({
        client: 'pg',
        prefix: 'dev_',
        connection: {
          ssl: false,
          application_name: null,
          host: 'localhost',
          user: 'postgres',
          password: 'password',
          port: 5555,
        },
      });
    });

    it('overrides split database environment settings without masking other values', async () => {
      process.env.APP_CONFIG_backend = JSON.stringify({ auth: { keys: null } });
      process.env.APP_CONFIG_backend_database_client = 'embedded-postgres';
      process.env.APP_CONFIG_backend_database_connection = JSON.stringify({
        port: 4321,
      });
      mockStartEmbeddedDb.mockResolvedValue({
        immediateInterrupt: true,
        embeddedDb: {
          configOverride: {
            client: 'pg',
            connection: { password: 'generated' },
          },
          close: jest.fn(),
        },
      });

      runBackend({ entry: 'src/index' });
      await jest.advanceTimersByTimeAsync(100);

      const env = mockSpawn.mock.calls[0][2]?.env;
      expect(env).toMatchObject({
        APP_CONFIG_backend: process.env.APP_CONFIG_backend,
        APP_CONFIG_backend_database_client: '"pg"',
        APP_CONFIG_backend_database_connection: JSON.stringify({
          port: 4321,
          password: 'generated',
        }),
      });
      expect(env?.APP_CONFIG_backend_database).toBeUndefined();
    });

    it('should forward configPaths and targetDir to startEmbeddedDb', async () => {
      runBackend({
        entry: 'src/index',
        targetDir: '/root/packages/backend',
        configPaths: ['../../config/local.yaml'],
      });
      await jest.advanceTimersByTimeAsync(100);

      expect(mockSpawn.mock.calls[0][1]).toEqual(
        expect.arrayContaining(['--config', '../../config/local.yaml']),
      );
      expect(mockStartEmbeddedDb).toHaveBeenCalledWith({
        configPaths: ['../../config/local.yaml'],
        targetDir: '/root/packages/backend',
        signal: expect.any(AbortSignal),
      });
    });

    it('should not inject config override when startEmbeddedDb returns undefined', async () => {
      mockStartEmbeddedDb.mockResolvedValue({ immediateInterrupt: true });

      runBackend({ entry: 'src/index' });
      await jest.advanceTimersByTimeAsync(100);

      const spawnEnv = mockSpawn.mock.calls[0][2]?.env as Record<
        string,
        string
      >;
      expect(spawnEnv.APP_CONFIG_backend_database).toBeUndefined();
    });
  });

  describe('node preload flags', () => {
    it('should forward --require flags in order', async () => {
      runBackend({ entry: 'src/index', require: ['./a.js', './b.js'] });
      await jest.advanceTimersByTimeAsync(100);

      const args = mockSpawn.mock.calls[0][1];
      expect(args?.slice(0, 5)).toEqual([
        '--enable-source-maps',
        '--require',
        require.resolve(
          '@backstage/cli-module-build/config/backendLifecycle.cjs',
        ),
        '--require',
        require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
      ]);
      expect(args?.filter(a => a.startsWith('--require='))).toEqual([
        '--require=./a.js',
        '--require=./b.js',
      ]);
    });

    it('should forward --import flags in order', async () => {
      runBackend({ entry: 'src/index', import: ['./a.js', './b.js'] });
      await jest.advanceTimersByTimeAsync(100);

      const args = mockSpawn.mock.calls[0][1];
      expect(args?.filter(a => a.startsWith('--import='))).toEqual([
        '--import=./a.js',
        '--import=./b.js',
      ]);
    });
  });
});
