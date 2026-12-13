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
import { startEmbeddedPostgres } from '@internal/embedded-postgres';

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

/** Reads the development database settings and starts PostgreSQL when requested. */
export async function startEmbeddedDb(options: StartEmbeddedDbOptions) {
  options.signal?.throwIfAborted();
  const dbConfig = await readDatabaseConfig(
    options.configPaths,
    options.targetDir,
  );
  options.signal?.throwIfAborted();
  return {
    immediateInterrupt: dbConfig.immediateInterrupt,
    embeddedDb:
      dbConfig.client === 'embedded-postgres'
        ? await startEmbeddedDbInternal(dbConfig.connection, options.signal)
        : undefined,
  };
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

  const database = await startEmbeddedPostgres({
    modulePath: embeddedPostgresPath,
    connection: {
      user,
      password,
      port,
      flags: {
        ...userConfig?.flags,
        postgres: ['-h', host, ...(userConfig?.flags?.postgres ?? [])],
      },
    },
    signal,
    unref: true,
    onLog: message => console.error('[embedded-postgres]', message),
  });
  database.exited.catch(error => console.error(error));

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
    close: database.close,
  };
}

export async function readDatabaseConfig(
  configPaths?: string[],
  targetDir?: string,
) {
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
    const database = config.getOptionalConfig('backend.database');
    // The default database service uses in-memory SQLite when no database is configured.
    const client = database
      ? database.getOptionalString('client')
      : 'better-sqlite3';
    const plugins = database?.getOptionalConfig('plugin');
    const localClients = ['embedded-postgres', 'better-sqlite3', 'sqlite3'];
    const immediateInterrupt =
      localClients.includes(client ?? '') &&
      (plugins?.keys() ?? []).every(id => {
        const plugin = plugins!.getConfig(id);
        const pluginClient = plugin.getOptionalString('client') ?? client;
        // An embedded server uses pg in the backend. A plugin connection override
        // can point that client at an independently operated database.
        return (
          localClients.includes(pluginClient ?? '') &&
          !(pluginClient === 'embedded-postgres' && plugin.has('connection'))
        );
      });
    if (client !== 'embedded-postgres') return { client, immediateInterrupt };

    // Parse the raw connection value with zod rather than reading sub-keys
    // through the config reader, because the config reader's fallback chain
    // throws when a lower-priority config file has connection as a string.
    const rawConnection = config.getOptional('backend.database.connection');
    // A client-only override may inherit a SQLite connection string.
    if (typeof rawConnection === 'string' || rawConnection === undefined) {
      return { client, immediateInterrupt };
    }
    const result = connectionSchema.safeParse(rawConnection);
    if (!result.success) {
      throw new Error(
        `Invalid backend.database.connection for embedded PostgreSQL: ${result.error.issues
          .map(issue => `${issue.path.join('.')}: ${issue.message}`)
          .join(', ')}`,
      );
    }
    return { client, immediateInterrupt, connection: result.data };
  } finally {
    config.close();
  }
}
