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
import type { ConnectionLookupIdentity } from '../api/ConnectionType';

/** Derives an origin and path identity, normalized for lookup and uniqueness. */
export function getBaseUrlLookupIdentity(config: {
  baseUrl: string;
}): ConnectionLookupIdentity {
  const url = new URL(config.baseUrl);
  const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  return { key: 'baseUrl', value: `${url.origin}${path}` };
}
