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

/** @jest-environment node */

import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { startEmbeddedPostgres } from './startEmbeddedPostgres';

jest.mock('node:child_process', () => ({ spawn: jest.fn() }));

const options = {
  modulePath: '/project/embedded-postgres/index.js',
  connection: { user: 'postgres', password: 'test', port: 23456 },
};

function mockChild() {
  const child = Object.assign(new EventEmitter(), {
    connected: true,
    ref: jest.fn(),
    unref: jest.fn(),
    send: jest.fn<void, [unknown, (error?: Error | null) => void]>(),
    disconnect: jest.fn(() => {
      child.connected = false;
    }),
  });
  jest.mocked(spawn).mockReturnValue(child as any);
  return child;
}

afterEach(() => jest.clearAllMocks());

it('waits for readiness and cleanup, forwards logs, and preserves caller spawn options', async () => {
  const child = mockChild();
  const onLog = jest.fn();
  const starting = startEmbeddedPostgres({
    ...options,
    uid: 123,
    gid: 456,
    output: 'inherit',
    unref: true,
    onLog,
  });
  expect(spawn).toHaveBeenCalledWith(process.execPath, expect.any(Array), {
    detached: true,
    windowsHide: true,
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    uid: 123,
    gid: 456,
  });
  expect(child.send).toHaveBeenCalledWith(
    options.connection,
    expect.any(Function),
  );
  child.emit('message', { log: 'initializing' });
  expect(onLog).toHaveBeenCalledWith('initializing');
  expect(child.unref).not.toHaveBeenCalled();
  child.emit('message', { ready: true });
  const database = await starting;
  expect(child.unref).toHaveBeenCalledTimes(1);
  let closed = false;
  const closing = database.close().then(() => {
    closed = true;
  });
  await Promise.resolve();
  expect(closed).toBe(false);
  expect(child.ref).toHaveBeenCalledTimes(1);
  expect(child.send).toHaveBeenCalledWith('stop', expect.any(Function));
  expect(child.disconnect).not.toHaveBeenCalled();
  child.emit('exit', 0, null);
  await closing;
  expect(child.disconnect).toHaveBeenCalledTimes(1);
  await expect(database.exited).resolves.toBeUndefined();
  expect(child.listenerCount('message')).toBe(0);
});

it('preserves collision diagnostics and observes early exits and IPC failures', async () => {
  const collision = {
    error: 'port is busy',
    stack: 'original stack',
    collision: true,
  };
  const cases = [
    {
      fail: (child: ReturnType<typeof mockChild>) =>
        child.emit('message', collision),
      expected: collision,
    },
    {
      fail: (child: ReturnType<typeof mockChild>) =>
        child.emit('exit', 1, null),
      expected: { message: 'Embedded Postgres helper exited with 1' },
    },
    {
      fail: (child: ReturnType<typeof mockChild>) =>
        child.send.mock.calls[0][1](new Error('IPC failed')),
      expected: { message: 'IPC failed' },
    },
  ];
  for (const { fail, expected } of cases) {
    const child = mockChild();
    const starting = startEmbeddedPostgres(options);
    const failed = starting.catch(error => error);
    fail(child);
    await new Promise(resolve => setImmediate(resolve));
    child.connected = false;
    child.emit('exit', 0, null);
    expect(await failed).toMatchObject(
      'error' in expected
        ? { message: expected.error, stack: expected.stack, collision: true }
        : expected,
    );
    expect(child.listenerCount('message')).toBe(0);
    expect(child.unref).not.toHaveBeenCalled();
  }
});

it('rejects pre-aborted starts and cancels pending or ready helpers without waiting for cleanup', async () => {
  const alreadyAborted = new AbortController();
  alreadyAborted.abort(new Error('already cancelled'));
  await expect(
    startEmbeddedPostgres({ ...options, signal: alreadyAborted.signal }),
  ).rejects.toThrow('already cancelled');
  expect(spawn).not.toHaveBeenCalled();

  const child = mockChild();
  const abort = new AbortController();
  const starting = startEmbeddedPostgres({ ...options, signal: abort.signal });
  abort.abort(new Error('cancel startup'));
  // No exit event is emitted until after the cancellation has returned.
  await expect(starting).rejects.toThrow('cancel startup');
  expect(child.disconnect).toHaveBeenCalledTimes(1);
  expect(child.unref).toHaveBeenCalled();
  child.emit('exit', 0, null);

  const runningChild = mockChild();
  const stop = new AbortController();
  const running = startEmbeddedPostgres({ ...options, signal: stop.signal });
  runningChild.emit('message', { ready: true });
  const database = await running;
  stop.abort();
  expect(runningChild.disconnect).toHaveBeenCalledTimes(1);
  runningChild.emit('exit', 1, null);
  await expect(database.exited).rejects.toThrow(
    'Embedded Postgres helper exited with 1',
  );
  expect(runningChild.listenerCount('message')).toBe(0);
});
