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

/*
 * Handles for the features that documentation pages can give to an embedded app. They are
 * plain values with no imports, so that a page can import them without pulling the Backstage
 * packages, and their React 18, into the microsite. The runtime in `./features/index.ts`
 * loads the real feature, once, when an app asks for its handle.
 */

/** Stands for a feature that the runtime loads when an embedded app uses it. */
export interface FeatureHandle<TId extends string = string> {
  readonly id: TId;
}

function handle<TId extends string>(id: TId): FeatureHandle<TId> {
  return { id };
}

/** The catalog plugin: the catalog index page and the entity pages. */
export const catalog = handle('catalog');

/**
 * Demo data for the catalog plugin: a catalog API from the mock APIs of Backstage, with a
 * short list of example entities.
 */
export const demoCatalog = handle('demo-catalog');
