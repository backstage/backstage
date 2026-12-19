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

import { HttpRequestListener } from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import { AsyncLocalStorage } from 'node:async_hooks';
import { EventEmitter } from 'node:events';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dispatchListeners } from './dispatchListeners';

describe('dispatchListeners', () => {
  const req = { method: 'GET', url: '/x' } as IncomingMessage;
  const res = {} as ServerResponse;

  function run(listeners: HttpRequestListener[]) {
    const logger = mockServices.logger.mock();
    return new Promise<{ error: unknown; logger: typeof logger }>(resolve => {
      dispatchListeners(
        req,
        res,
        listeners,
        error => resolve({ error, logger }),
        logger,
      );
    });
  }

  it('passes the request along and treats route signals as fall-through', async () => {
    const calls = new Array<string>();
    const { error } = await run([
      (_q, _s, next) => {
        calls.push('a');
        next();
      },
      (_q, _s, next) => {
        calls.push('b');
        next('route');
      },
      async (_q, _s, next) => {
        calls.push('c');
        await Promise.resolve();
        next('router');
      },
      (_q, _s, next) => {
        calls.push('d');
        next(null);
      },
      (_q, _s, next) => {
        calls.push('e');
        next(false);
      },
      (_q, _s, next) => {
        calls.push('f');
        next(0);
      },
      (_q, _s, next) => {
        calls.push('g');
        next('');
      },
      (_q, _s, next) => {
        calls.push('h');
        next();
      },
    ]);
    expect(calls).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
    expect(error).toBeUndefined();
  });

  it('keeps the async local storage context across listeners', async () => {
    const storage = new AsyncLocalStorage<string>();
    const seen = new Array<string | undefined>();
    const listeners: HttpRequestListener[] = [
      async (_q, _s, next) => {
        await new Promise(resolve => setTimeout(resolve, 1));
        seen.push(storage.getStore());
        next();
      },
      (_q, _s, next) => {
        seen.push(storage.getStore());
        setImmediate(next);
      },
      async () => {
        await new Promise(resolve => setTimeout(resolve, 1));
        seen.push(storage.getStore());
        throw new Error('boom');
      },
    ];
    const error = await new Promise(resolve => {
      storage.run('ctx', () =>
        dispatchListeners(
          req,
          res,
          listeners,
          e => {
            seen.push(storage.getStore());
            resolve(e);
          },
          mockServices.logger.mock(),
        ),
      );
    });
    expect(seen).toEqual(['ctx', 'ctx', 'ctx', 'ctx']);
    expect(error).toEqual(new Error('boom'));

    // A listener that calls next() from a callback that runs outside the
    // request's context, such as an event from a shared connection
    const shared = new EventEmitter();
    const later = new Promise<string | undefined>(resolve => {
      storage.run('ctx', () =>
        dispatchListeners(
          req,
          res,
          [
            (_q, _s, next) => {
              shared.once('ready', () => next());
            },
            (_q, response) => {
              resolve(storage.getStore());
              response.end?.();
            },
          ],
          () => {},
          mockServices.logger.mock(),
        ),
      );
    });
    storage.run('other', () => shared.emit('ready'));
    await expect(later).resolves.toBe('ctx');
  });

  it('stops at the first failure, whether thrown, rejected or passed to next', async () => {
    const boom = new Error('boom');
    const never = jest.fn();
    for (const failing of [
      () => {
        throw boom;
      },
      () => Promise.reject(boom),
      (_q: unknown, _s: unknown, next: (e?: unknown) => void) => next(boom),
    ] as HttpRequestListener[]) {
      const { error } = await run([failing, never]);
      expect(error).toBe(boom);
    }
    expect(never).not.toHaveBeenCalled();

    for (const value of [undefined, null, false, 0, '', 'route', 'router']) {
      const { error: wrapped } = await run([
        () => Promise.reject(value),
        never,
      ]);
      expect(wrapped).toEqual(
        new Error(`Request listener failed with ${String(value)}`),
      );
      const { error: thrown } = await run([
        () => {
          throw value;
        },
        never,
      ]);
      expect(thrown).toEqual(
        new Error(`Request listener failed with ${String(value)}`),
      );
    }
    expect(never).not.toHaveBeenCalled();
  });

  it('ignores and logs misuse after a listener has passed the request on', async () => {
    const second = jest.fn<void, Parameters<HttpRequestListener>>(
      (_q, _s, next) => next(),
    );
    let lateReject!: (e: Error) => void;
    const { error, logger } = await run([
      (_q, _s, next) => {
        next();
        next();
        return new Promise<void>((_resolve, reject) => {
          lateReject = reject;
        });
      },
      second,
    ]);
    expect(error).toBeUndefined();
    expect(second).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledWith(
      'HTTP request listener at index 0 called next() more than once for GET /x',
    );

    const late = Object.assign(new TypeError('late'), {
      body: 'x'.repeat(10000),
      cause: new Error('cause'),
    });
    lateReject(late);
    await new Promise(resolve => setImmediate(resolve));
    expect(logger.error).toHaveBeenCalledTimes(1);
    const [message, logged] = logger.error.mock.calls[0];
    expect(message).toBe(
      'HTTP request listener at index 0 failed after passing on GET /x',
    );
    expect(logged).toBeInstanceOf(Error);
    // Only the name is an own property, which is what the logger spreads
    expect({ ...(logged as object) }).toEqual({ name: 'TypeError' });
    expect(logged).toMatchObject({
      name: 'TypeError',
      message: 'late',
      stack: late.stack,
    });
    expect((logged as Error).cause).toBeUndefined();
  });
});
