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
import { z } from 'zod/v4';
import type { ConnectionLookupIdentity } from '../api/ConnectionType';
import { connectionBaseUrlSchema } from './connectionBaseUrlSchema';
import { getBaseUrlLookupIdentity } from './getBaseUrlLookupIdentity';
import { getHostLookupIdentity } from './getHostLookupIdentity';

type LookupIdentityContext = {
  getBaseUrlLookupIdentity(): ConnectionLookupIdentity;
  getHostLookupIdentity(): ConnectionLookupIdentity | undefined;
};

/**
 * Adds a required HTTP(S) base URL to a connection's config schema and derives
 * its base URL lookup identity from that URL. Spread the result into
 * createConnectionType. Base URLs retain context paths and receive a trailing
 * slash for resolving relative paths. Override identity with a callback using
 * the context's helpers, which are bound to the parsed connection configuration.
 */
export function withBaseUrl<TShape extends z.ZodRawShape>(
  schema: z.ZodObject<TShape>,
  options: {
    identity?: (
      ctx: LookupIdentityContext,
    ) => ConnectionLookupIdentity | undefined;
  } = {},
) {
  return {
    configSchema: schema.extend({ baseUrl: connectionBaseUrlSchema }),
    getLookupIdentity: (config: { baseUrl: string }) =>
      options.identity
        ? options.identity({
            getBaseUrlLookupIdentity: () => getBaseUrlLookupIdentity(config),
            getHostLookupIdentity: () => getHostLookupIdentity(config),
          })
        : getBaseUrlLookupIdentity(config),
  };
}
