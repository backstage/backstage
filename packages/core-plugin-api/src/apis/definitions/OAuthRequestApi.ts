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

import * as frontend from '@backstage/frontend-plugin-api';

/**
 * @public
 * @deprecated Use `OAuthRequesterOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type OAuthRequesterOptions<TOAuthResponse> =
  frontend.OAuthRequesterOptions<TOAuthResponse>;

/**
 * @public
 * @deprecated Use `OAuthRequester` from `@backstage/frontend-plugin-api` instead.
 */
export type OAuthRequester<TAuthResponse> =
  frontend.OAuthRequester<TAuthResponse>;

/**
 * @public
 * @deprecated Use `PendingOAuthRequest` from `@backstage/frontend-plugin-api` instead.
 */
export type PendingOAuthRequest = frontend.PendingOAuthRequest;

/**
 * @public
 * @deprecated Use `OAuthRequestApi` from `@backstage/frontend-plugin-api` instead.
 */
export type OAuthRequestApi = frontend.OAuthRequestApi;

/**
 * @public
 * @deprecated Use `coreApis.internal.oauthRequest` from `@backstage/frontend-plugin-api` instead.
 */
export const oauthRequestApiRef: typeof frontend.oauthRequestApiRef =
  frontend.oauthRequestApiRef;
