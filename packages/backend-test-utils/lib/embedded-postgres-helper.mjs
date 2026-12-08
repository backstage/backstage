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

import { once } from 'node:events';
import { rmSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

class PortCollisionError extends Error {}

async function run() {
  // Register before initialization so a worker exit during startup is observed.
  const disconnected = once(process, 'disconnect');
  const [options] = await Promise.race([
    once(process, 'message'),
    disconnected,
  ]);
  if (!process.connected) {
    return;
  }

  const { packagePath, connection, postgresConnectionFlags } = options;
  // The embedded package creates a temporary password file during initdb.
  if (process.platform !== 'win32') {
    process.umask(0o077);
  }
  const databaseDir = await mkdtemp(join(tmpdir(), 'backstage-test-pg-'));
  let started = false;
  let pg;
  try {
    const { default: EmbeddedPostgres } = await import(
      pathToFileURL(packagePath).href
    );
    let startupLog = '';
    pg = new EmbeddedPostgres({
      ...connection,
      databaseDir,
      persistent: false,
      postgresFlags: ['-h', connection.host, '-F', ...postgresConnectionFlags],
      onLog(message) {
        if (started) {
          return;
        }
        startupLog = (startupLog + message).slice(-8192);
      },
    });
    await pg.initialise();
    if (!process.connected) {
      return;
    }

    startupLog = '';
    try {
      await Promise.race([pg.start(), disconnected]);
      if (!process.connected) {
        if (!pg.process) {
          // start() can still spawn. Finish cleanup and exit this dedicated
          // helper without yielding to any pending startup callbacks.
          rmSync(databaseDir, { recursive: true, force: true });
          process.exit(0);
        }
        return;
      }
    } catch (cause) {
      // The wrapper may reject without an error when the server exits.
      const message =
        [cause?.message ?? cause, startupLog.trim()]
          .filter(Boolean)
          .join('\n') || 'Postgres failed to start';
      if (
        /could not bind [^\r\n]*: (?:address already in use|only one usage of each socket address)/i.test(
          startupLog,
        )
      ) {
        throw new PortCollisionError(message);
      }
      throw new Error(message, { cause });
    }
    started = true;
    // The worker can disconnect between the connected check and the write.
    process.send({ ready: true }, () => {});
    await disconnected;
  } finally {
    try {
      // stop() listens for the child process exit event, which may have already fired.
      const child = pg?.process;
      if (
        child ? child.exitCode === null && child.signalCode === null : started
      ) {
        await pg.stop();
      }
    } finally {
      await rm(databaseDir, { recursive: true, force: true });
    }
  }
}

async function main() {
  try {
    await run();
  } catch (error) {
    if (!process.connected) {
      throw error;
    }
    await new Promise(resolve =>
      process.send(
        {
          error: error?.message || String(error),
          stack: error?.stack,
          collision: error instanceof PortCollisionError,
        },
        () => resolve(),
      ),
    );
  } finally {
    if (process.connected) {
      process.disconnect();
    }
  }
  // The wrapper installs its own exit hooks. The helper has already cleaned up.
  process.exit(0);
}

if (import.meta.main) {
  void main();
}
