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
import { ValidateClusterApiServerUrlOptions } from './validateClusterApiServerUrl';

export type CatalogClusterLocatorOptions =
  ValidateClusterApiServerUrlOptions & {
    dangerouslyAllowSkipTLSVerify?: boolean;
    trustedLocations?: string[];
  };

export function readCatalogClusterLocatorOptions(
  config: Config,
): CatalogClusterLocatorOptions {
  return {
    dangerouslyAllowClusterUrls: config.getOptionalStringArray(
      'dangerouslyAllowClusterUrls',
    ),
    dangerouslyAllowSkipTLSVerify: config.getOptionalBoolean(
      'dangerouslyAllowSkipTLSVerify',
    ),
    trustedLocations: readTrustedLocations(config),
  };
}

/**
 * A trailing `*` must follow a `/`, or cover a whole location type such as
 * `my-provider:*`. Directly after a hostname or port, `url:https://example.com*`
 * would also match a URL whose host is elsewhere, such as
 * `https://example.com@other.host/`; a `*` anywhere else is matched literally
 * and silently matches nothing.
 */
const VALID_WILDCARD_PATTERN = /^(?:[^*]*\/|[^:/*]+:)\*$/;

function readTrustedLocations(config: Config): string[] | undefined {
  const patterns = config.getOptionalStringArray('trustedLocations');
  for (const pattern of patterns ?? []) {
    if (pattern.includes('*') && !VALID_WILDCARD_PATTERN.test(pattern)) {
      throw new Error(
        `Invalid trustedLocations entry "${pattern}": a wildcard is only allowed as a trailing "/*", or as "<type>:*"`,
      );
    }
  }
  return patterns;
}
