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

import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { InputError } from '@backstage/errors';
import { Knex } from 'knex';

/**
 * Parses the entity refs that a read of changes is limited to, into a sorted
 * list of unique, lowercase refs. Returns undefined for no limit.
 *
 * @remarks
 *
 * Only full refs are supported, since they are the only key that stays the
 * same through updates, deletions and the entity being created again.
 */
export function parseEntityChangeRefs(
  values: string[] | undefined,
): string[] | undefined {
  if (!values?.length) {
    return undefined;
  }

  const unique = new Set<string>();
  for (const value of values) {
    let ref;
    try {
      ref = parseEntityRef(value.trim());
    } catch {
      throw new InputError(
        `Invalid entity ref "${value}", expected kind:namespace/name`,
      );
    }
    unique.add(stringifyEntityRef(ref).toLowerCase());
  }

  return [...unique].sort();
}

export function applyEntityChangeRefs(
  query: Knex.QueryBuilder,
  entityRefs: string[] | undefined,
): Knex.QueryBuilder {
  if (!entityRefs?.length) {
    return query;
  }
  return query.whereIn('final_entities.entity_ref', entityRefs);
}
