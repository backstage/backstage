/*
 * Copyright 2020 The Backstage Authors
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

import type { JsonValue } from '@backstage/types';
import * as frontend from '@backstage/frontend-plugin-api';

/**
 * @public
 * @deprecated Use `StorageValueSnapshot` from `@backstage/frontend-plugin-api` instead.
 */
export type StorageValueSnapshot<TValue extends JsonValue> =
  frontend.StorageValueSnapshot<TValue>;

/**
 * @public
 * @deprecated Use `StorageApi` from `@backstage/frontend-plugin-api` instead.
 */
export type StorageApi = frontend.StorageApi;

/**
 * @public
 * @deprecated Use `coreApis.storage` from `@backstage/frontend-plugin-api` instead.
 */
export const storageApiRef: typeof frontend.storageApiRef =
  frontend.storageApiRef;
