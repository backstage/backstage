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

import { spawn } from 'node:child_process';
import {
  isAbsolute as isAbsolutePath,
  resolve as resolvePath,
} from 'node:path';
import { z } from 'zod';
import getPort from 'get-port';
import { ConfigSources } from '@backstage/config-loader';
import { targetPaths } from '@backstage/cli-common';
import { randomUUID } from 'node:crypto';
import { ForwardedError } from '@backstage/errors';
import { embeddedPostgresProcess } from '@internal/embedded-postgres';

export interface EmbeddedDbConnectionConfig {
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  flags?: {
    postgres?: string[];
    initdb?: string[];
  };
}

const connectionSchema: z.ZodType<EmbeddedDbConnectionConfig> = z.object({
  connectionString: z.never().optional(),
  type: z.literal('default').optional(),
  host: z.string().min(1).optional(),
  port: z.number().int().min(1).max(65535).optional(),
  user: z.string().min(1).optional(),
  password: z.string().min(1).optional(),
  flags: z
    .object({
      postgres: z.array(z.string()).optional(),
      initdb: z.array(z.string()).optional(),
    })
    .optional(),
});

export interface StartEmbeddedDbOptions {
  configPaths?: string[];
  targetDir?: string;
  signal?: AbortSignal;
}

/**
 * Reads the database configuration from the app config and, if the client is
 * `embedded-postgres`, starts an embedded Postgres instance. Returns the config
 * override to inject into the child process, or `undefined` if the database
 * client is not `embedded-postgres`.
 */
export async function startEmbeddedDb(options: StartEmbeddedDbOptions): Promise<
  | {
      configOverride: Record<string, unknown>;
      close(): Promise<void>;
    }
  | undefined
> {
  options.signal?.throwIfAborted();
  const dbConfig = await readDatabaseConfig(
    options.configPaths,
    options.targetDir,
  );
  options.signal?.throwIfAborted();
  if (dbConfig?.client !== 'embedded-postgres') {
    return undefined;
  }

  return startEmbeddedDbInternal(dbConfig.connection, options.signal);
}

async function startEmbeddedDbInternal(
  userConfig?: EmbeddedDbConnectionConfig,
  signal?: AbortSignal,
) {
  if (process.getuid?.() === 0) {
    throw new Error(
      'Embedded PostgreSQL development requires a non-root user. Run the CLI as a non-root user or configure an external PostgreSQL connection.',
    );
  }

  const host = userConfig?.host ?? 'localhost';
  const user = userConfig?.user ?? 'postgres';
  const password = userConfig?.password ?? randomUUID();
  const port = userConfig?.port ?? (await getPort({ host }));
  let embeddedPostgresPath: string;
  try {
    embeddedPostgresPath = require.resolve('embedded-postgres');
  } catch (error) {
    throw new ForwardedError(
      `Failed to resolve 'embedded-postgres'. It must be installed as an explicit dependency in your project`,
      error,
    );
  }

  // Isolate both Postgres and the library's exit hooks from terminal signals.
  const child = spawn(
    process.execPath,
    [
      '--eval',
      `(${embeddedPostgresProcess.toString()})(${JSON.stringify(
        embeddedPostgresPath,
      )}, ${JSON.stringify(require.resolve('@seydx/win-job'))})`,
    ],
    {
      detached: true,
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    },
  );
  child.on('message', (message: { log?: string }) => {
    if (message.log) {
      console.error('[embedded-postgres]', message.log);
    }
  });
  const disconnect = () => {
    child.unref();
    if (child.connected) {
      child.disconnect();
    }
  };
  signal?.addEventListener('abort', disconnect, { once: true });
  if (signal?.aborted) {
    disconnect();
  }
  const exitPromise = new Promise<void>((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Embedded Postgres helper exited with code ${code}`));
      }
    });
  });
  exitPromise.then(
    () => signal?.removeEventListener('abort', disconnect),
    () => signal?.removeEventListener('abort', disconnect),
  );
  // Observe failures even while the backend is running.
  exitPromise.catch(error => console.error(error));

  let aborted: () => void;
  let ready: (message: { ready?: boolean; error?: string }) => void;
  await new Promise<void>((resolve, reject) => {
    aborted = () => reject(signal?.reason);
    ready = message => {
      if (message.error) {
        reject(new Error(message.error));
      } else if (message.ready) {
        resolve();
      }
    };
    child.on('message', ready);
    signal?.addEventListener('abort', aborted, { once: true });
    if (signal?.aborted) {
      aborted();
      return;
    }
    exitPromise.then(
      () =>
        reject(new Error('Embedded Postgres helper exited before starting')),
      reject,
    );
    child.send({
      user,
      password,
      port,
      flags: {
        ...userConfig?.flags,
        postgres: ['-h', host, ...(userConfig?.flags?.postgres ?? [])],
      },
    });
  })
    .catch(async error => {
      if (child.connected) {
        child.disconnect();
      }
      if (!signal?.aborted) {
        await exitPromise.catch(() => {});
      }
      throw error;
    })
    .finally(() => {
      signal?.removeEventListener('abort', aborted);
      child.removeListener('message', ready);
    });

  child.unref();

  const configOverride: Record<string, unknown> = {
    client: 'pg',
  };
  const defaultedConnection: Record<string, string | number> = {};
  if (!userConfig?.host) {
    defaultedConnection.host = host;
  }
  if (!userConfig?.user) {
    defaultedConnection.user = user;
  }
  if (!userConfig?.password) {
    defaultedConnection.password = password;
  }
  if (!userConfig?.port) {
    defaultedConnection.port = port;
  }
  if (Object.keys(defaultedConnection).length > 0) {
    configOverride.connection = defaultedConnection;
  }

  return {
    configOverride,
    async close() {
      child.ref();
      if (child.connected) {
        child.disconnect();
      }
      await exitPromise;
    },
  };
}

async function readDatabaseConfig(
  configPaths?: string[],
  targetDir?: string,
): Promise<
  | {
      client: string;
      connection?: EmbeddedDbConnectionConfig;
    }
  | undefined
> {
  const rootDir = targetPaths.rootDir;
  const configBaseDir = targetDir ?? rootDir;
  const source = ConfigSources.default({
    rootDir,
    allowMissingDefaultConfig: true,
    argv: (configPaths ?? []).flatMap(p => [
      '--config',
      isAbsolutePath(p) ? p : resolvePath(configBaseDir, p),
    ]),
  });

  const config = await ConfigSources.toConfig(source);
  try {
    const client = config.getOptionalString('backend.database.client');
    if (client !== 'embedded-postgres') {
      return undefined;
    }

    // Parse the raw connection value with zod rather than reading sub-keys
    // through the config reader, because the config reader's fallback chain
    // throws when a lower-priority config file has connection as a string.
    const rawConnection = config.getOptional('backend.database.connection');
    // A client-only override may inherit a SQLite connection string.
    if (typeof rawConnection === 'string' || rawConnection === undefined) {
      return { client };
    }
    const result = connectionSchema.safeParse(rawConnection);
    if (!result.success) {
      throw new Error(
        `Invalid backend.database.connection for embedded PostgreSQL: ${result.error.issues
          .map(issue => `${issue.path.join('.')}: ${issue.message}`)
          .join(', ')}`,
      );
    }
    return { client, connection: result.data };
  } finally {
    config.close();
  }
}
