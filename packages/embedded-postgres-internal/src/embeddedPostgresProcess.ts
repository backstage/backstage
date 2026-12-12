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

import type { EmbeddedPostgresOptions } from './types';

// Serialized entry point for a detached, IPC-connected Node supervisor. Send
// EmbeddedPostgresOptions once and wait for ready/error; disconnect to clean up.
// Keep all runtime dependencies and helpers inside its body.
export function embeddedPostgresProcess(
  modulePath: string,
  jobModulePath: string,
) {
  const os = require('node:os') as typeof import('node:os');
  const fs = require('node:fs/promises') as typeof import('node:fs/promises');
  const { resolve: resolvePath } =
    require('node:path') as typeof import('node:path');
  const { spawn } =
    require('node:child_process') as typeof import('node:child_process');
  const { once } = require('node:events') as typeof import('node:events');

  function terminate(pid: number) {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
        throw error;
      }
    }
  }

  async function closeJob(job: import('@seydx/win-job').Job) {
    job.terminate();
    for (let i = 0; i < 200 && job.pids().length > 0; i++) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    if (job.pids().length > 0) {
      throw new Error('Embedded Postgres job did not terminate');
    }
    job.close();
  }

  // The library runs in its own group so its exit hooks cannot terminate the
  // supervisor. Keep the worker alive until explicit shutdown, including after
  // PostgreSQL exits on its own, so it cannot run beforeExit hooks unexpectedly.
  function runPostgres(
    entryPath: string,
    databaseDir: string,
    terminateWorker: (pid: number) => void,
  ) {
    const { pathToFileURL } = require('node:url') as typeof import('node:url');
    const { once: workerOnce } =
      require('node:events') as typeof import('node:events');
    let stopping = false;
    let stop: () => void;
    const stopped = new Promise<void>(resolve => {
      stop = () => {
        stopping = true;
        resolve();
      };
    });
    process.on('message', message => {
      if (
        message &&
        typeof message === 'object' &&
        'type' in message &&
        message.type === 'shutdown'
      ) {
        stop!();
      }
    });
    process.once('disconnect', () => {
      setTimeout(
        () =>
          process.platform === 'win32'
            ? process.exit(1)
            : terminateWorker(process.pid),
        2000,
      ).unref();
      stop!();
    });
    async function startPostgres() {
      const [options] = (await workerOnce(process, 'message')) as [
        EmbeddedPostgresOptions,
      ];
      // initdb's password file is temporary and must be private to this user.
      if (process.platform !== 'win32') {
        process.umask(0o077);
      }
      let pg: import('embedded-postgres').default | undefined;
      let startupLog = '';
      let started = false;
      try {
        const { default: EmbeddedPostgres } = (await import(
          pathToFileURL(entryPath).href
        )) as typeof import('embedded-postgres');
        pg = new EmbeddedPostgres({
          databaseDir,
          user: options.user,
          password: options.password,
          port: options.port,
          persistent: false,
          postgresFlags: options.flags?.postgres ?? [],
          initdbFlags: options.flags?.initdb ?? [],
          onError(messageOrError) {
            process.send?.(
              { log: String(messageOrError) },
              undefined,
              undefined,
              () => {},
            );
          },
          onLog(message) {
            if (!started) {
              startupLog = (startupLog + message).slice(-16_384);
            }
          },
        });
        await pg.initialise();
        if (!stopping) {
          startupLog = '';
          await Promise.race([pg.start(), stopped]);
          if (!stopping) {
            started = true;
            startupLog = '';
            process.send?.({ ready: true }, undefined, undefined, () => {});
          }
        }
        await stopped;
      } catch (error) {
        if (process.connected) {
          await new Promise<void>(resolve => {
            process.send?.(
              {
                error:
                  [error?.message ?? error, startupLog.trim()]
                    .filter(Boolean)
                    .join('\n') || 'Postgres failed to start',
                stack: error?.stack,
                collision:
                  /could not bind [^\r\n]*: (?:address already in use|only one usage of each socket address)/i.test(
                    startupLog,
                  ),
              },
              undefined,
              undefined,
              () => resolve(),
            );
          });
        }
        throw error;
      } finally {
        // The library has no public liveness check. Its stop() waits for an exit
        // event, which may have already fired for the underlying child.
        const child = (
          pg as unknown as
            | { process?: import('node:child_process').ChildProcess }
            | undefined
        )?.process;
        if (
          pg &&
          (!child || (child.exitCode === null && child.signalCode === null))
        ) {
          await pg.stop();
        }
      }
    }
    startPostgres()
      .finally(() => {
        // A dead supervisor cannot collect descendants after this worker exits.
        if (!process.connected && process.platform !== 'win32') {
          terminateWorker(process.pid);
        }
      })
      .then(
        () => process.exit(0),
        () => process.exit(1),
      );
  }

  let stopping = !process.connected;
  let requestStop: () => void;
  const stopped = new Promise<void>(resolve => {
    requestStop = () => {
      stopping = true;
      resolve();
    };
  });
  process.once('disconnect', requestStop!);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, requestStop!);
  }

  async function main() {
    if (stopping) {
      return;
    }
    const message = await Promise.race([once(process, 'message'), stopped]);
    if (stopping) {
      return;
    }
    const [options] = message as [EmbeddedPostgresOptions];
    // Older CLI versions sweep backstage-dev-db-* directories without PID markers.
    const tmpDir = await fs.mkdtemp(
      resolvePath(os.tmpdir(), 'backstage-embedded-db-'),
    );
    let job: import('@seydx/win-job').Job | undefined;
    let worker: ReturnType<typeof spawn> | undefined;
    let exited: Promise<unknown> | undefined;
    try {
      if (stopping) {
        return;
      }
      if (process.platform === 'win32') {
        job = new (
          require(jobModulePath) as typeof import('@seydx/win-job')
        ).Job();
      }
      worker = spawn(
        process.execPath,
        [
          '--eval',
          `(${runPostgres.toString()})(${JSON.stringify(
            modulePath,
          )}, ${JSON.stringify(tmpDir)}, ${terminate.toString()})`,
        ],
        {
          detached: true,
          windowsHide: true,
          stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
        },
      );
      exited = once(worker, 'close');
      if (worker.pid) {
        // Assignment precedes configuration, so the worker cannot start Postgres outside the job.
        try {
          job?.assign(worker.pid);
        } catch (error) {
          worker.kill('SIGKILL');
          throw error;
        }
      }
      worker.on('message', response => {
        if (response && typeof response === 'object' && 'error' in response) {
          // Startup errors are reported over IPC; callers decide whether to retry.
          requestStop!();
        }
        if (process.connected) {
          process.send?.(response, undefined, undefined, () => {});
        }
      });
      worker.send(options);
      await Promise.race([
        stopped,
        exited.then(() => {
          throw new Error(
            `Embedded Postgres worker exited unexpectedly (code ${worker?.exitCode}, signal ${worker?.signalCode})`,
          );
        }),
      ]);
    } finally {
      // Give PostgreSQL a short chance to release OS resources. A separate
      // supervisor can still terminate a blocked worker or a hanging stop().
      let groupTerminated = false;
      const timeout = setTimeout(() => {
        if (job) {
          job.terminate();
        } else if (worker?.pid) {
          terminate(worker.pid);
          groupTerminated = true;
        }
      }, 2000);
      try {
        if (worker?.connected) {
          worker.send({ type: 'shutdown' }, () => {});
        }
        await exited?.catch(() => {});
      } finally {
        clearTimeout(timeout);
        // A Job remains valid after its original worker has exited.
        if (job) {
          await closeJob(job);
        } else if (worker?.pid && !groupTerminated) {
          terminate(worker.pid);
        }
      }
      await fs.rm(tmpDir, { recursive: true, force: true, maxRetries: 3 });
    }
  }

  main()
    .catch(async error => {
      process.exitCode = 1;
      if (process.connected) {
        await new Promise<void>(resolve => {
          process.send?.({ error: String(error) }, undefined, undefined, () =>
            resolve(),
          );
        });
      } else {
        console.error(error);
      }
    })
    .finally(() => {
      if (process.connected) {
        process.disconnect?.();
      }
    });
}
