/*
 * Copyright 2023 The Backstage Authors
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

import { JSX } from 'react';
import type { InternalCoreApis } from './coreApis';
import { SwappableComponentRef } from '../../components';
import { createApiRef } from '../system';

// Retain documentation link targets in declarations.
export type { InternalCoreApis };

/**
 * API for looking up components based on component refs.
 *
 * @public
 */
export interface SwappableComponentsApi {
  getComponent<
    TInnerComponentProps extends {},
    TExternalComponentProps extends {} = TInnerComponentProps,
  >(
    ref: SwappableComponentRef<TInnerComponentProps, TExternalComponentProps>,
  ): (props: TInnerComponentProps) => JSX.Element | null;
}

/**
 * The `ApiRef` of {@link SwappableComponentsApi}.
 *
 * @public
 * @deprecated Use {@link InternalCoreApis.swappableComponents | coreApis.internal.swappableComponents} instead.
 */
export const swappableComponentsApiRef =
  createApiRef<SwappableComponentsApi>().with({
    id: 'core.swappable-components',
    pluginId: 'app',
  });
