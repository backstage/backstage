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

import type { FrontendFeature } from '@backstage/frontend-plugin-api';
import type { FeatureHandle } from '../handles';

/**
 * The features that an embedded app can be made of, by handle (see `../handles.ts`). Every feature is a chunk of its
 * own that is only loaded when an embed asks for it, and then shared by all embeds.
 */
const loaders = {
  catalog: () => import('./catalog'),
  'demo-catalog': () => import('./demo-catalog'),
};

export type FeatureId = keyof typeof loaders;

const loaded = new Map<string, Promise<FrontendFeature[]>>();

/**
 * Loads a feature, once: embeds that ask for it at the same time share the same request.
 */
function loadFeature({ id }: FeatureHandle): Promise<FrontendFeature[]> {
  const existing = loaded.get(id);
  if (existing) {
    return existing;
  }
  const loader = loaders[id as FeatureId];
  if (!loader) {
    throw new Error(
      `Unknown feature '${id}' for an embedded Backstage app, use one of: ${Object.keys(
        loaders,
      ).join(', ')}`,
    );
  }
  const promise = loader().then(module => module.default);
  loaded.set(id, promise);
  return promise;
}

export async function loadFeatures(
  handles: FeatureHandle[],
): Promise<FrontendFeature[]> {
  return (await Promise.all(handles.map(loadFeature))).flat();
}
