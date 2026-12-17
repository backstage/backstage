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

import { Config } from '@backstage/config';
import {
  PlaceholderAllowRule,
  PlaceholderAllowSourceRule,
  PlaceholderCrossRepositoryAccess,
} from '../processors/PlaceholderProcessor';

const VALID_MODES = new Set<PlaceholderCrossRepositoryAccess>([
  'same-repository',
  'same-integration',
  'any',
]);

export function readPlaceholderConfig(config: Config): {
  crossRepositoryAccess: PlaceholderCrossRepositoryAccess;
  allow: PlaceholderAllowRule[];
} {
  const root = config.getOptionalConfig('catalog.placeholders');
  const mode = (root?.getOptionalString('crossRepositoryAccess') ??
    'same-repository') as PlaceholderCrossRepositoryAccess;
  if (!VALID_MODES.has(mode)) {
    throw new Error(
      `Invalid catalog.placeholders.crossRepositoryAccess '${mode}', expected one of: same-repository, same-integration, any`,
    );
  }

  const allow: PlaceholderAllowRule[] =
    root?.getOptionalConfigArray('allow')?.map(entry => {
      const host = entry.getString('host');
      const paths = entry.getOptionalStringArray('paths');
      const sources: PlaceholderAllowSourceRule[] | undefined = entry
        .getOptionalConfigArray('sources')
        ?.map(source => {
          const sourceHost = source.getString('host');
          const sourcePaths = source.getOptionalStringArray('paths');
          return sourcePaths !== undefined
            ? { host: sourceHost, paths: sourcePaths }
            : { host: sourceHost };
        });
      const keys = entry.getOptionalStringArray('keys');
      return {
        host,
        ...(paths !== undefined ? { paths } : {}),
        ...(sources !== undefined ? { sources } : {}),
        ...(keys !== undefined ? { keys } : {}),
      };
    }) ?? [];

  return {
    crossRepositoryAccess: mode,
    allow,
  };
}
