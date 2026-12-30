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
  createServiceFactory,
  coreServices,
} from '@backstage/backend-plugin-api';
import {
  DefaultRootLoggerService,
  DefaultRootLoggerServiceOptions,
} from '@backstage/backend-defaults/rootLogger';
import { createConfigSecretEnumerator } from '@backstage/backend-defaults/rootConfig';
import { loadConfigSchema } from '@backstage/config-loader';
import { getPackages } from '@manypkg/get-packages';
import { resolve as resolvePath } from 'node:path';
import { dynamicPluginsSchemasServiceRef } from './schemas';

/**
 * @public
 */
export type DynamicPluginsRootLoggerFactoryOptions = Omit<
  DefaultRootLoggerServiceOptions,
  'meta'
>;

/** @ignore */
const dynamicPluginsRootLoggerServiceFactoryWithOptions = (
  options?: DynamicPluginsRootLoggerFactoryOptions,
) =>
  createServiceFactory({
    service: coreServices.rootLogger,
    deps: {
      config: coreServices.rootConfig,
      schemas: dynamicPluginsSchemasServiceRef,
    },
    async factory({ config, schemas }) {
      const logger = DefaultRootLoggerService.create({
        ...options,
        meta: {
          service: 'backstage',
        },
      });

      const configSchema = await loadConfigSchema({
        // The packages are read from their own directories, since strict package
        // manager layouts don't make them resolvable by name. Without the schema
        // of a package, its secrets would not be redacted.
        dependencies: [],
        packagePaths: (
          await getPackages(process.cwd())
        ).packages.map(p => resolvePath(p.dir, 'package.json')),
        onSchemaError: error => logger.warn(error.message),
      });

      const secretEnumerator = await createConfigSecretEnumerator({
        logger,
        schema: (await schemas.addDynamicPluginsSchemas(configSchema)).schema,
      });
      logger.addRedactions(secretEnumerator(config));
      config.subscribe?.(() => logger.addRedactions(secretEnumerator(config)));

      return logger;
    },
  });

/**
 * @public
 * @deprecated Use {@link dynamicPluginsFeatureLoader} instead, which gathers all services and features required for dynamic plugins.
 */
export const dynamicPluginsRootLoggerServiceFactory = Object.assign(
  dynamicPluginsRootLoggerServiceFactoryWithOptions,
  dynamicPluginsRootLoggerServiceFactoryWithOptions(),
);
