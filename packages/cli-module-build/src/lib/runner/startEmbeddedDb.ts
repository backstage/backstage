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
import { getPortPromise } from 'portfinder';
import { ConfigSources } from '@backstage/config-loader';
import { targetPaths } from '@backstage/cli-common';
import chalk from 'chalk';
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
  host: z.string().optional(),
  port: z.number().optional(),
  user: z.string().optional(),
  password: z.string().optional(),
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
  console.warn(
    chalk.yellow(
      'WARNING: Using embedded-postgres for local development is experimental and subject to change',
    ),
  );

  const host = userConfig?.host ?? 'localhost';
  const user = userConfig?.user ?? 'postgres';
  const password = userConfig?.password ?? 'postgres';
  const port = userConfig?.port ?? (await getPortPromise());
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
    connection: { user, password, port, flags: userConfig?.flags },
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

    // Parse the raw connection value with zod rather than reading sub-keys
    // through the config reader, because the config reader's fallback chain
    // throws when a lower-priority config file has connection as a string.
    const rawConnection = config.getOptional('backend.database.connection');
    const connectionResult = connectionSchema.safeParse(rawConnection);
    const connection = connectionResult.success
      ? connectionResult.data
      : undefined;

    return { client, connection, immediateInterrupt };
  } finally {
    config.close();
  }
}
