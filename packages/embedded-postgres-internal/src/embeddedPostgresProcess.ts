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
/* istanbul ignore next */
function embeddedPostgresProcess(modulePath: string) {
  const { spawn } =
    require('node:child_process') as typeof import('node:child_process');
  const { once } = require('node:events') as typeof import('node:events');

  // Run the library in a detached worker so its process exit hooks are isolated
  // from the supervisor's signal handling. The worker owns its data directory.
  function runPostgres(entryPath: string) {
    const fs = require('node:fs/promises') as typeof import('node:fs/promises');
    const { tmpdir } = require('node:os') as typeof import('node:os');
    const { dirname, join } =
      require('node:path') as typeof import('node:path');
    const { pathToFileURL } = require('node:url') as typeof import('node:url');
    const { once: workerOnce } =
      require('node:events') as typeof import('node:events');
    const stopped = workerOnce(process, 'disconnect');
    let started = false;
    async function startPostgres() {
      const [options] = (await workerOnce(process, 'message')) as [
        EmbeddedPostgresOptions,
      ];
      let databaseDir: string | undefined;
      // An explicit close keeps IPC open to report shutdown failures.
      const closeRequested = workerOnce(process, 'message');
      // The library has no public process liveness check.
      type Database = Pick<
        import('embedded-postgres').default,
        'initialise' | 'start' | 'stop'
      > & {
        process?: import('node:child_process').ChildProcess;
      };
      let pg: Database | undefined;
      // initdb's password file is temporary and must be private to this user.
      if (process.platform !== 'win32') {
        process.umask(0o077);
      }
      let startupLog = '';
      try {
        // Older CLIs sweep backstage-dev-db-* directories without ownership markers.
        databaseDir = await fs.mkdtemp(
          join(tmpdir(), 'backstage-embedded-db-'),
        );
        const { default: EmbeddedPostgres } = (await import(
          pathToFileURL(entryPath).href
        )) as typeof import('embedded-postgres');
        pg = new EmbeddedPostgres({
          databaseDir,
          user: options.user,
          password: options.password,
          port: options.port,
          persistent: true,
          // Package managers block the install script that creates these on Linux.
          autoRehydrateSymlinks: true,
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
        }) as unknown as Database;
        if (!process.connected) return;
        await pg.initialise();
        if (process.connected) {
          startupLog = '';
          const starting = pg.start();
          await Promise.race([starting, stopped]);
          if (!process.connected && !pg.process) {
            // start() spawns asynchronously and reports readiness via stderr.
            // A disconnect can arrive before spawn, or readiness may never be logged.
            let check: NodeJS.Timeout | undefined;
            try {
              await Promise.race([
                starting,
                new Promise<void>(resolve => {
                  check = setInterval(() => {
                    if (pg?.process) resolve();
                  }, 25);
                }),
              ]);
            } finally {
              clearInterval(check);
            }
          }
          if (process.connected) {
            started = true;
            startupLog = '';
            process.send?.({ ready: true }, undefined, undefined, () => {});
          }
        }
        await Promise.race([stopped, closeRequested]);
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
        const child = pg?.process;
        if (child && databaseDir && process.platform === 'win32') {
          // The library calls taskkill /f on Windows. Use the pg_ctl shipped
          // alongside this server and take over the library's exit-hook handle.
          pg!.process = undefined;
          if (child.exitCode === null && child.signalCode === null) {
            const exited = workerOnce(child, 'exit');
            const { execFile } =
              require('node:child_process') as typeof import('node:child_process');
            const { promisify } =
              require('node:util') as typeof import('node:util');
            const pgCtl = join(dirname(child.spawnfile), 'pg_ctl.exe');
            let attempts = 0;
            while (child.exitCode === null && child.signalCode === null) {
              try {
                await promisify(execFile)(
                  pgCtl,
                  ['stop', '-D', databaseDir, '-m', 'fast', '-W'],
                  { windowsHide: true },
                );
                break;
              } catch (error) {
                attempts++;
                if (attempts === 1) {
                  console.error('Failed to request PostgreSQL shutdown', error);
                }
                // During startup the postmaster may not accept signals yet.
                if (
                  (attempts === 1 && typeof error.code !== 'number') ||
                  attempts === 5
                ) {
                  process.send?.(
                    {
                      shutdownError: `Failed to stop PostgreSQL in ${databaseDir}: ${error}. Retrying in the background.`,
                    },
                    undefined,
                    undefined,
                    () => {},
                  );
                }
                const retryDelay = attempts < 5 ? 1000 : 10_000;
                await new Promise(resolve => setTimeout(resolve, retryDelay));
              }
            }
            await exited;
          }
        } else if (
          pg &&
          (!child || (child.exitCode === null && child.signalCode === null))
        ) {
          await pg.stop();
        }
        if (databaseDir) {
          await fs.rm(databaseDir, {
            recursive: true,
            force: true,
            maxRetries: 3,
          });
        }
      }
    }
    function exit(code: number) {
      // Everything is cleaned up by now. The library's exit hook would only
      // print a notice that it can't run.
      process.removeAllListeners('exit');
      process.exit(code);
    }
    startPostgres().then(
      () => exit(0),
      error => {
        if (started && process.connected) {
          process.send?.(
            { shutdownError: String(error) },
            undefined,
            undefined,
            () => exit(1),
          );
        } else {
          if (!process.connected && error) console.error(error);
          exit(1);
        }
      },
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
    if (process.platform === 'win32') {
      // Verify that this installation can request a graceful shutdown before
      // letting it start a postmaster.
      const { dirname } = require('node:path') as typeof import('node:path');
      const { pathToFileURL } =
        require('node:url') as typeof import('node:url');
      const { execFile } =
        require('node:child_process') as typeof import('node:child_process');
      const { promisify } = require('node:util') as typeof import('node:util');
      const binaries = require.resolve(
        `@embedded-postgres/windows-${process.arch}`,
        {
          paths: [dirname(modulePath)],
        },
      );
      const { pg_ctl } = await import(pathToFileURL(binaries).href);
      await promisify(execFile)(pg_ctl, ['--version'], { windowsHide: true });
      if (stopping) return;
    }
    const worker = spawn(
      process.execPath,
      ['--eval', `(${runPostgres.toString()})(${JSON.stringify(modulePath)})`],
      {
        detached: true,
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
      },
    );
    const exited = once(worker, 'exit');
    worker.on('message', response => {
      if (process.connected) {
        process.send?.(response, undefined, undefined, () => {});
      }
    });
    // Explicit close is sent only after readiness. Keep the return channel
    // open for diagnostics until the caller exits or disconnects.
    process.once('message', () => {
      stopping = true;
      if (worker.connected) worker.send('stop', () => {});
    });
    worker.send(options);
    try {
      await Promise.race([stopped, exited]);
    } finally {
      if (worker.connected) worker.disconnect();
    }
    const [code, signal] = await exited;
    if (!stopping) {
      throw new Error(
        `Embedded Postgres worker exited (code ${code}, signal ${signal})`,
      );
    }
    process.exitCode = code ?? 1;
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

export { embeddedPostgresProcess };
