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
 * @deprecated Use `AppTheme` from `@backstage/frontend-plugin-api` instead.
 */
export type AppTheme = frontend.AppTheme;

/**
 * @public
 * @deprecated Use `AppThemeApi` from `@backstage/frontend-plugin-api` instead.
 */
export type AppThemeApi = frontend.AppThemeApi;

/**
 * @public
 * @deprecated Use `coreApis.appTheme` from `@backstage/frontend-plugin-api` instead.
 */
export const appThemeApiRef: typeof frontend.appThemeApiRef =
  frontend.appThemeApiRef;
