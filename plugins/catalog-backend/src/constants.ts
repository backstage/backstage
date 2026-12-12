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

/** @public */
export const CATALOG_CONFLICTS_TOPIC = 'experimental.catalog.conflict';
/** @public */
export const CATALOG_ERRORS_TOPIC = 'experimental.catalog.errors';
/**
 * The events topic that catalog entity changes are published to, when that is
 * enabled with `catalog.experimentalEntityChangeEvents.enabled`.
 *
 * @public
 */
export const CATALOG_ENTITY_CHANGES_TOPIC =
  'experimental.catalog.entity.changes';
