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

import type { ClientOptions } from '@opensearch-project/opensearch';

/**
 * Options passed to the `@opensearch-project/opensearch` client.
 *
 * The `service` field records the AWS service resolved by the provider. It is
 * used by the search engine to derive indexing behavior (for example,
 * OpenSearch Serverless does not support a completion refresh) and is ignored
 * by the client itself.
 *
 * @remarks
 *
 * `service` is intentionally public: providers registered through the
 * `opensearchProviderExtensionPoint` must be able to report the service they
 * resolved so that signing and bulk-refresh behavior stay consistent. It is
 * optional and additive, so existing client options and providers are
 * unaffected.
 *
 * @public
 */
export type OpenSearchClientOptions = ClientOptions & {
  service?: 'es' | 'aoss';
};
