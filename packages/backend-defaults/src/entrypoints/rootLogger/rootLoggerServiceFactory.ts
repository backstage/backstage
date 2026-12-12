/*
 * Copyright 2022 The Backstage Authors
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
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import { createConfigSecretEnumerator } from '../rootConfig/createConfigSecretEnumerator';
import { DefaultRootLoggerService } from './DefaultRootLoggerService';
import { getRootLoggerConfig } from './config';
import { jsonFormat } from './formats';
import { LoggerFormat, RootLoggerFormat } from './types';

function getLoggerFormat(
  format: RootLoggerFormat | undefined,
): LoggerFormat | undefined {
  switch (format) {
    case 'json':
      return jsonFormat();
    case 'console':
      return DefaultRootLoggerService.colorFormat();
    default:
      // Leave the NODE_ENV based default in DefaultRootLoggerService.create
      return undefined;
  }
}

/**
 * Root-level logging.
 *
 * See {@link @backstage/backend-plugin-api#RootLoggerService}
 * and {@link https://backstage.io/docs/backend-system/core-services/root-logger | the service docs}
 * for more information.
 *
 * @public
 */
export const rootLoggerServiceFactory = createServiceFactory({
  service: coreServices.rootLogger,
  deps: {
    config: coreServices.rootConfig,
  },
  async factory({ config }) {
    const rootLoggerConfig = getRootLoggerConfig(config);
    const format = getLoggerFormat(rootLoggerConfig.format);

    const logger = DefaultRootLoggerService.create({
      meta: {
        service: 'backstage',
        ...rootLoggerConfig.meta,
      },
      level: rootLoggerConfig.level,
      ...(format && { format }),
    });

    const secretEnumerator = await createConfigSecretEnumerator({ logger });
    const allowlist = new Set(
      rootLoggerConfig.redactAllowlist?.map(a => a.trim()),
    );
    logger.addRedactions(
      [...secretEnumerator(config)].filter(s => !allowlist.has(s.trim())),
    );
    config.subscribe?.(() => {
      const newAllowlist = new Set(
        getRootLoggerConfig(config).redactAllowlist?.map(a => a.trim()),
      );
      logger.addRedactions(
        [...secretEnumerator(config)].filter(s => !newAllowlist.has(s.trim())),
      );
    });

    logger.setLevelOverrides(rootLoggerConfig.overrides ?? []);
    config.subscribe?.(() =>
      logger.setLevelOverrides(getRootLoggerConfig(config).overrides ?? []),
    );

    return logger;
  },
});
