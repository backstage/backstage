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

import { BackendFeature, ServiceFactory } from '@backstage/backend-plugin-api';
import { isPromise, unwrapFeature } from '@internal/backend';
import { BackendInitializer } from './BackendInitializer';
import {
  Backend,
  BackendStartOptions,
  BackendStartupResult,
  ExtensionPointFactoryMiddleware,
} from './types';

export class BackstageBackend implements Backend {
  #initializer: BackendInitializer;

  constructor(
    defaultServiceFactories: ServiceFactory[],
    extensionPointFactoryMiddleware?: ExtensionPointFactoryMiddleware[],
    instanceId?: string,
  ) {
    this.#initializer = new BackendInitializer(
      defaultServiceFactories,
      extensionPointFactoryMiddleware,
      instanceId,
    );
  }

  add(feature: BackendFeature | Promise<{ default: BackendFeature }>): void {
    if (isPromise(feature)) {
      this.#initializer.add(feature.then(unwrapFeature));
    } else {
      this.#initializer.add(unwrapFeature(feature));
    }
  }

  async start(
    options?: BackendStartOptions,
  ): Promise<{ result: BackendStartupResult }> {
    return await this.#initializer.start(options);
  }

  async stop(): Promise<void> {
    await this.#initializer.stop();
  }
}
