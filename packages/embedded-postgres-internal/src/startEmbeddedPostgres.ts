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
import { embeddedPostgresProcess } from './embeddedPostgresProcess';
import type {
  EmbeddedPostgresOptions,
  EmbeddedPostgresResponse,
} from './types';

/**
 * Starts one database attempt; connection policy and retries belong to callers.
 * Startup errors retain their stack and a `collision` flag for retry decisions.
 */
export async function startEmbeddedPostgres(options: {
  modulePath: string;
  connection: EmbeddedPostgresOptions;
  signal?: AbortSignal;
  uid?: number;
  gid?: number;
  output?: 'ignore' | 'inherit';
  unref?: boolean;
  onLog?: (message: string) => void;
}) {
  const { signal } = options;
  signal?.throwIfAborted();
  // Isolate both Postgres and the library's exit hooks from terminal signals.
  const child = spawn(
    process.execPath,
    [
      '--eval',
      `(${embeddedPostgresProcess.toString()})(${JSON.stringify(
        options.modulePath,
      )})`,
    ],
    {
      detached: true,
      windowsHide: true,
      stdio: [
        'ignore',
        options.output ?? 'ignore',
        options.output ?? 'ignore',
        'ipc',
      ],
      uid: options.uid,
      gid: options.gid,
    },
  );
  let rejectClose: ((error: Error) => void) | undefined;
  const log = (message: EmbeddedPostgresResponse) => {
    if (message.log) options.onLog?.(message.log);
    if (message.shutdownError) rejectClose?.(new Error(message.shutdownError));
  };
  child.on('message', log);
  const disconnect = () => {
    child.unref();
    if (child.connected) child.disconnect();
  };
  const exited = new Promise<void>((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, exitSignal) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `Embedded Postgres helper exited with ${exitSignal ?? code}`,
          ),
        );
      }
    });
  });
  const cleanup = () => {
    signal?.removeEventListener('abort', disconnect);
    child.removeListener('message', log);
  };
  // Observe both outcomes even if the helper exits before its handle is returned.
  // Callers can still await exited to receive the failure.
  void exited.then(cleanup, cleanup);
  signal?.addEventListener('abort', disconnect, { once: true });

  let aborted: () => void;
  let ready: (message: EmbeddedPostgresResponse) => void;
  await new Promise<void>((resolve, reject) => {
    aborted = () => reject(signal?.reason);
    ready = message => {
      if (message.error) {
        const error = Object.assign(new Error(message.error), {
          collision: message.collision ?? false,
        });
        error.stack = message.stack ?? error.stack;
        reject(error);
      } else if (message.ready) {
        resolve();
      }
    };
    child.on('message', ready);
    signal?.addEventListener('abort', aborted, { once: true });
    if (signal?.aborted) {
      disconnect();
      aborted();
      return;
    }
    exited.then(
      () =>
        reject(
          new Error(
            'Embedded Postgres helper exited before reporting readiness',
          ),
        ),
      reject,
    );
    child.send(options.connection, error => {
      if (error) reject(error);
    });
  })
    .catch(async error => {
      // An interrupt disconnects without waiting. Otherwise keep the child
      // referenced until cleanup finishes and the startup error can be reported.
      if (!signal?.aborted) {
        if (child.connected) child.disconnect();
        await exited.catch(() => {});
      }
      throw error;
    })
    .finally(() => {
      signal?.removeEventListener('abort', aborted);
      child.removeListener('message', ready);
    });

  if (options.unref) child.unref();
  let closing: Promise<void> | undefined;
  return {
    exited,
    close() {
      if (closing) return closing;
      child.ref();
      if (!child.connected) return exited;
      closing = new Promise<void>((resolve, reject) => {
        rejectClose = reject;
        exited.then(resolve, reject);
        child.send('stop', error => {
          if (error && child.connected) reject(error);
        });
      }).finally(disconnect);
      return closing;
    },
  };
}
