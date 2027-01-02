/*
 * Copyright 2021 The Backstage Authors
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

import { Entity } from '@backstage/catalog-model';
import { ErrorLike, isError } from '@backstage/errors';
import { DeferredEntity } from '@backstage/plugin-catalog-node';
import type { PreparedDeferredEntity } from './types';
import stableStringify from 'fast-json-stable-stringify';
import { Knex } from 'knex';
import chunk from 'lodash/chunk';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

/** Maximum number of parent links, excluding the candidate itself. */
export const MAX_ANCESTOR_DEPTH = 32;

/** Rescheduling and superseding the previous claim must be one atomic write. */
export function processingSchedule(knex: Knex) {
  return {
    next_update_at: knex.fn.now(),
    processing_revision: knex.raw('processing_revision + 1'),
  };
}

export function prepareDeferredEntity(
  entityRef: string,
  { entity, locationKey }: DeferredEntity,
): PreparedDeferredEntity {
  return { entityRef, entity, locationKey, hash: generateStableHash(entity) };
}

export function generateStableHash(entity: Entity) {
  return createHash('sha1')
    .update(stableStringify({ ...entity }))
    .digest('hex');
}

export function generateTargetKey(target: string) {
  return target.length > 255
    ? `${target.slice(0, 180)}#sha256:${createHash('sha256')
        .update(target)
        .digest('hex')}`
    : target;
}

/**
 * Batch values for whereInArray only where each value needs a bind parameter.
 * An empty list produces no queries, including on PostgreSQL.
 */
export function whereInArrayBatches(knex: Knex, values: string[]) {
  if (!values.length) return [];
  return knex.client.config.client === 'pg' ? [values] : chunk(values, 500);
}

/** Applies an array-backed WHERE clause with a stable query shape on PostgreSQL. */
export function whereInArray(column: string, values: string[]) {
  return (qb: Knex.QueryBuilder) => {
    if (qb.client.config.client === 'pg') {
      qb.whereRaw('?? = ANY(?::text[])', [column, values]);
    } else {
      qb.whereIn(column, values);
    }
  };
}

/**
 * Retries an operation on database deadlock errors.
 *
 * @remarks
 * With a root Knex instance, the callback may run more than once. When wrapping
 * a transaction, recreate the entire transaction on each attempt. Keep
 * non-database side effects outside the callback, since they cannot be rolled
 * back.
 *
 * With an existing Knex transaction, the callback runs exactly once and any
 * deadlock is propagated to the owner, which must retry the whole transaction.
 * Retrying only a statement or savepoint inside an aborted transaction is unsafe.
 */
export async function retryOnDeadlock<T>(
  fn: () => Promise<T>,
  knex: Knex | Knex.Transaction,
  retries = 3,
  baseMs = 25,
): Promise<T> {
  // Retrying a statement inside an existing transaction is unsafe. In
  // PostgreSQL a deadlock aborts the entire transaction, while in MySQL it
  // rolls the transaction back. Let the caller retry the whole transaction
  // instead.
  if (knex.isTransaction) {
    return fn();
  }

  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (e: unknown) {
      if (isDeadlockError(knex, e) && attempt < retries) {
        await sleep(baseMs * Math.pow(2, attempt));
        attempt++;
        continue;
      }
      throw e;
    }
  }
}

/**
 * Checks if the given error is a deadlock error for the database engine in use.
 */
export function isDeadlockError(
  knex: Knex | Knex.Transaction,
  e: unknown,
): e is ErrorLike {
  if (knex.client.config.client.includes('pg')) {
    // PostgreSQL deadlock detection via error code
    return isError(e) && e.code === '40P01';
  }

  if (knex.client.config.client.includes('mysql')) {
    return isError(e) && (e as any).errno === 1213;
  }

  return false;
}
