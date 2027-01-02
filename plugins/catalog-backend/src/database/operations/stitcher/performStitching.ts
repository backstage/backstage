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

import { ENTITY_STATUS_CATALOG_PROCESSING_TYPE } from '@backstage/catalog-client';
import {
  ANNOTATION_EDIT_URL,
  ANNOTATION_VIEW_URL,
  Entity,
  EntityRelation,
} from '@backstage/catalog-model';
import { AlphaEntity, EntityStatusItem } from '@backstage/catalog-model/alpha';
import { SerializedError } from '@backstage/errors';
import { Knex } from 'knex';
import { createHash } from 'node:crypto';
import stableStringify from 'fast-json-stable-stringify';
import {
  DbFinalEntitiesRow,
  DbRefreshStateRow,
  DbRelationsRow,
  DbSearchRow,
  DbStitchQueueRow,
} from '../../tables';
import { buildEntitySearch } from './buildEntitySearch';
import { markDeferredStitchCompleted } from './markDeferredStitchCompleted';
import {
  applyStitchRequests,
  StitchPublicationSupersededError,
} from './markForStitching';
import { markDeferredStitchFailed } from './markDeferredStitchFailed';
import { syncSearchRows } from './syncSearchRows';
import { StitchLeaseExpiresAt } from './getDeferredStitchableEntities';
import { LoggerService } from '@backstage/backend-plugin-api';
import { retryOnDeadlock, whereInArray } from '../../util';
import { assignGeneration } from './assignGeneration';

function generateStableHash(entity: Entity) {
  return createHash('sha1')
    .update(stableStringify({ ...entity }))
    .digest('hex');
}

// See https://github.com/facebook/react/blob/f0cf832e1d0c8544c36aa8b310960885a11a847c/packages/react-dom-bindings/src/shared/sanitizeURL.js
const scriptProtocolPattern =
  // eslint-disable-next-line no-control-regex
  /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*\:/i;

function compareCodeUnits(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}

/**
 * Assembles ingestion outputs for a claimed reference and publishes the final
 * entity and its search rows atomically. Pass the claim's ticket and lease
 * unchanged so a superseded worker cannot publish stale results.
 *
 * The final entity row is a stable slot for the entity ref. Its `entity_id`
 * starts out equal to the first candidate's ID and is kept across deletion
 * and re-creation, while `metadata.uid` always comes from the current
 * candidate. A live incumbent stays elected within the strongest eligible
 * location key tier, even when orphaned. With no processed candidates the
 * slot becomes a tombstone.
 *
 * Requires a root connection so each publication can commit or roll back
 * independently and retry the entire transaction on deadlock.
 *
 * @returns `changed` for a published entity or tombstone, `unchanged` for a
 * matching hash, or `abandoned` if there was nothing to publish or another
 * write or claim superseded this attempt.
 */
export async function performStitching(options: {
  knex: Knex;
  logger: LoggerService;
  entityRef: string;
  stitchTicket: string;
  stitchLeaseExpiresAt: StitchLeaseExpiresAt;
}): Promise<'changed' | 'unchanged' | 'abandoned'> {
  const { knex, logger, entityRef, stitchTicket, stitchLeaseExpiresAt } =
    options;
  if (knex.isTransaction) {
    throw new Error('Stitch publication requires a root database connection');
  }

  // Changed publications consume the claim themselves. Exceptions leave it
  // queued for retry. Only no-ops and abandoned attempts settle separately.
  let settleClaim = false;

  try {
    const [candidates, slotResult] = await Promise.all([
      knex<DbRefreshStateRow>('refresh_state')
        .select(
          'entity_id',
          'processed_entity',
          'location_key',
          'errors',
          'orphan',
        )
        .where('entity_ref', entityRef)
        // Legacy processed rows predate readiness tracking. Order in the
        // database so sub-millisecond differences survive driver conversion.
        .orderByRaw('CASE WHEN ready_at IS NULL THEN 0 ELSE 1 END')
        .orderBy('ready_at')
        .orderBy('entity_id'),
      knex<DbFinalEntitiesRow>('final_entities')
        .where('entity_ref', entityRef)
        .select({
          slotId: 'entity_id',
          previousHash: 'hash',
          live: knex.raw('CASE WHEN final_entity IS NULL THEN 0 ELSE 1 END'),
          winnerId: knex.raw('COALESCE(winner_candidate_id, entity_id)'),
        }),
    ]);

    const slot = slotResult[0] as
      | {
          slotId: string;
          previousHash: string;
          live: number | string;
          winnerId: string;
        }
      | undefined;

    const previousWinnerId =
      slot && Number(slot.live) ? slot.winnerId : undefined;
    const eligible = candidates.filter(
      c => typeof c.processed_entity === 'string',
    );
    const keyed = eligible.filter(c => c.location_key);
    const tier = keyed.length ? keyed : eligible;
    const winner = tier.find(c => c.entity_id === previousWinnerId) ?? tier[0];
    if (!winner) {
      if (!slot || !previousWinnerId) {
        logger.debug(`Unable to stitch ${entityRef}, no processed candidate`);
        settleClaim = true;
        return 'abandoned';
      }
      const outcome = await publish(knex, () =>
        knex.transaction(tx =>
          writeTombstone({
            tx,
            entityRef,
            slotId: slot.slotId,
            previousWinnerId,
            stitchTicket,
            stitchLeaseExpiresAt,
          }),
        ),
      );
      settleClaim = outcome === 'abandoned';
      return outcome;
    }

    const { entity_id: candidateId, errors, orphan } = winner;
    const entity = JSON.parse(winner.processed_entity!) as AlphaEntity;
    let statusItems: EntityStatusItem[] = [];

    if (orphan) {
      logger.debug(`${entityRef} is an orphan`);
      entity.metadata.annotations = {
        ...entity.metadata.annotations,
        ['backstage.io/orphan']: 'true',
      };
    }
    if (errors) {
      const parsedErrors = JSON.parse(errors) as SerializedError[];
      if (Array.isArray(parsedErrors) && parsedErrors.length) {
        statusItems = parsedErrors.map(e => ({
          type: ENTITY_STATUS_CATALOG_PROCESSING_TYPE,
          level: 'error',
          message: `${e.name}: ${e.message}`,
          error: e,
        }));
      }
    }
    const shadowed = candidates.length - 1;
    if (shadowed) {
      statusItems.push({
        type: ENTITY_STATUS_CATALOG_PROCESSING_TYPE,
        level: 'warning',
        message: `Multiple sources claim ${entityRef}. This entity shadows ${shadowed} other candidate${
          shadowed === 1 ? '' : 's'
        }.`,
      });
    }
    // We opt to do this check here as we otherwise can't guarantee that it will be run after all processors
    for (const annotation of [ANNOTATION_VIEW_URL, ANNOTATION_EDIT_URL]) {
      const value = entity.metadata.annotations?.[annotation];
      if (typeof value === 'string' && scriptProtocolPattern.test(value)) {
        entity.metadata.annotations![annotation] =
          'https://backstage.io/annotation-rejected-for-security-reasons';
      }
    }

    // Keep both joins indexable. The stored winner of this ref may be
    // outgoing, so only the newly elected candidate can speak for this ref.
    const relationsResult = await knex('relations as r')
      .distinct({
        relationType: 'r.type',
        relationTarget: 'r.target_entity_ref',
      })
      .where('r.source_entity_ref', entityRef)
      .leftJoin('final_entities as explicit', join => {
        join
          .on('explicit.winner_candidate_id', 'r.originating_entity_id')
          .onNotNull('explicit.final_entity')
          .on('explicit.entity_ref', '<>', 'r.source_entity_ref');
      })
      .leftJoin('final_entities as legacy', join => {
        join
          .on('legacy.entity_id', 'r.originating_entity_id')
          .onNull('legacy.winner_candidate_id')
          .onNotNull('legacy.final_entity')
          .on('legacy.entity_ref', '<>', 'r.source_entity_ref');
      })
      .where(q =>
        q
          .where('r.originating_entity_id', candidateId)
          .orWhereNotNull('explicit.entity_id')
          .orWhereNotNull('legacy.entity_id'),
      );

    // Deliberately sorted here and not with ORDER BY in the relations query
    // above, for performance. A database sort compares in the database
    // collation, and with a non-C collation such as en_US that took about
    // 4.3 s of a 4.7 s query for an entity with 170k relations on
    // PostgreSQL, against about 70 ms for this sort. Collations also differ
    // between databases, so sorting here gives the same order everywhere.
    // Do not move the sort back into SQL.
    entity.relations = relationsResult
      .filter(row => row.relationType /* exclude null row, if relevant */)
      .sort(
        (a, b) =>
          compareCodeUnits(a.relationType!, b.relationType!) ||
          compareCodeUnits(a.relationTarget!, b.relationTarget!),
      )
      .map<EntityRelation>(row => ({
        type: row.relationType!,
        targetRef: row.relationTarget!,
      }));
    if (statusItems.length) {
      entity.status = {
        ...entity.status,
        items: [...(entity.status?.items ?? []), ...statusItems],
      };
    }

    // The hash covers the content but not the UID. While the slot and the
    // candidate share an ID, it is the plain content hash, exactly as before.
    // After re-creation the candidate ID is folded in, so that identical
    // content from a new candidate still publishes its new UID.
    const slotId = slot?.slotId ?? candidateId;
    const contentHash = generateStableHash(entity);
    const hash =
      slotId === candidateId
        ? contentHash
        : createHash('sha1')
            .update(`${contentHash}:${candidateId}`)
            .digest('hex');
    if (hash === slot?.previousHash) {
      logger.debug(`Skipped stitching of ${entityRef}, no changes`);
      settleClaim = true;
      return 'unchanged';
    }

    entity.metadata.uid = candidateId;
    if (!entity.metadata.etag) {
      // If the original data source did not have its own etag handling,
      // use the hash as a good-quality etag
      entity.metadata.etag = hash;
    }

    // This may throw if the entity is invalid, so we call it before
    // the final_entities write, even though we may end up not needing
    // to write the search index.
    const searchEntries = buildEntitySearch(slotId, entity);

    // The final_entities row and the search index rows have to land
    // together. If the search write fails on its own, the next stitch
    // attempt reads back the hash we just wrote and returns early as
    // unchanged, so the entity keeps a stale search index for good. It
    // stays readable by direct lookup and drops out of every filtered or
    // sorted list query.
    const writeOutcome = await publish(knex, () =>
      knex.transaction(tx =>
        writeEntity({
          tx,
          entityRef,
          candidateId,
          previousWinnerId,
          slotId,
          entity,
          hash,
          searchEntries,
          stitchTicket,
          stitchLeaseExpiresAt,
        }),
      ),
    );

    if (writeOutcome === 'abandoned') {
      logger.debug(`Entity ${entityRef} is already stitched, skipping write.`);
      settleClaim = true;
      return 'abandoned';
    }

    return 'changed';
  } catch (error) {
    try {
      await markDeferredStitchFailed({
        knex,
        entityRef,
        stitchTicket,
        stitchLeaseExpiresAt,
      });
    } catch (recordError) {
      // A database outage may also prevent recording the failure. Keep the
      // queued work and report the original stitching error to the caller.
      logger.warn(
        `Failed to record stitch failure for ${entityRef}`,
        recordError,
      );
    }
    throw error;
  } finally {
    if (settleClaim) {
      await markDeferredStitchCompleted({
        knex,
        entityRef,
        stitchTicket,
        stitchLeaseExpiresAt,
      });
    }
  }
}

/**
 * Runs one publication transaction, retrying on deadlock. A superseded
 * publication has already been rolled back and counts as abandoned.
 */
async function publish(
  knex: Knex,
  fn: () => Promise<'changed' | 'abandoned'>,
): Promise<'changed' | 'abandoned'> {
  return retryOnDeadlock(fn, knex).catch(error => {
    // Knex has rolled the publication back before rejecting the transaction.
    // Supersession is a normal abandonment, not a failure or deadlock retry.
    if (error instanceof StitchPublicationSupersededError) {
      return 'abandoned' as const;
    }
    throw error;
  });
}

async function hasValidTicket(
  tx: Knex.Transaction,
  entityRef: string,
  stitchTicket: string,
): Promise<boolean> {
  // Recheck on every attempt: a request or reclaimed claim may have
  // superseded this worker while its previous transaction rolled back.
  // Do not lock the queue here; processing locks refresh state before queue.
  const row = await tx<DbStitchQueueRow>('stitch_queue')
    .where('entity_ref', entityRef)
    .where('stitch_ticket', stitchTicket)
    .where('pending', false)
    .first();
  return Boolean(row);
}

// Early ticket checks only save work. A request or reclaim can still win
// during the write, so consume the exact claim after synchronizing search.
// Losing it must roll back the whole publication, not just skip settlement.
async function finishPublication(
  options: {
    tx: Knex.Transaction;
    entityRef: string;
    previousWinnerId?: string;
    candidateId?: string;
    stitchTicket: string;
    stitchLeaseExpiresAt: StitchLeaseExpiresAt;
  },
  slotId: string,
) {
  const { tx, entityRef, stitchTicket, stitchLeaseExpiresAt } = options;
  const peers = new Set<string>();

  // Invalidate peers atomically with the selection, never just because
  // incoming relations or diagnostics changed this entity's body.
  const { previousWinnerId, candidateId } = options;
  if (previousWinnerId !== candidateId) {
    const origins = [previousWinnerId, candidateId].filter(
      (id): id is string => id !== undefined,
    );
    const claims = await tx<DbRelationsRow>('relations')
      .distinct('source_entity_ref', 'target_entity_ref')
      .where(whereInArray('originating_entity_id', origins));
    for (const claim of claims) {
      peers.add(claim.source_entity_ref);
      peers.add(claim.target_entity_ref);
    }
    peers.delete(entityRef);
  }
  await applyStitchRequests({
    tx,
    request: peers,
    consume: [{ entityRef, stitchTicket, stitchLeaseExpiresAt }],
  });

  // Always lock the global counter last. PostgreSQL does this at commit.
  if (tx.client.config.client !== 'pg') {
    await assignGeneration(tx, slotId);
  }
}

async function writeEntity(options: {
  tx: Knex.Transaction;
  entityRef: string;
  candidateId: string;
  previousWinnerId?: string;
  slotId: string;
  entity: Entity;
  hash: string;
  searchEntries: DbSearchRow[];
  stitchTicket: string;
  stitchLeaseExpiresAt: StitchLeaseExpiresAt;
}): Promise<'changed' | 'abandoned'> {
  const { tx, entityRef, candidateId, entity, hash, stitchTicket } = options;
  const isMySQL = String(tx.client.config.client).includes('mysql');
  const isPostgres = tx.client.config.client === 'pg';

  if (!isPostgres && !(await hasValidTicket(tx, entityRef, stitchTicket))) {
    return 'abandoned';
  }

  // Upsert by ref so that an existing slot keeps its ID. A new row takes the
  // slot ID we predicted, which is the candidate's ID.
  // Knex's typed insert overload excludes raw INSERT SELECT bodies.
  const upsert = tx('final_entities')
    .insert(
      !isPostgres
        ? {
            entity_id: options.slotId,
            entity_ref: entityRef,
            final_entity: JSON.stringify(entity),
            hash,
            last_updated_at: tx.fn.now(),
            deleted_at: null,
            winner_candidate_id: candidateId,
          }
        : tx.raw(
            '(entity_id, entity_ref, final_entity, hash, last_updated_at, deleted_at, winner_candidate_id) ' +
              'select ?, ?, ?, ?, CURRENT_TIMESTAMP, NULL, ? ' +
              'where exists (select 1 from stitch_queue where entity_ref = ? and stitch_ticket = ? and next_stitch_at = ? and not pending)',
            [
              options.slotId,
              entityRef,
              JSON.stringify(entity),
              hash,
              candidateId,
              entityRef,
              stitchTicket,
              options.stitchLeaseExpiresAt,
            ],
          ),
    )
    .onConflict('entity_ref')
    .merge([
      'final_entity',
      'hash',
      'last_updated_at',
      'deleted_at',
      'winner_candidate_id',
    ]);

  // Another stitcher may have created the slot after our read. Its ID wins.
  let slotId: string;
  if (isMySQL) {
    await upsert;
    const row = await tx<DbFinalEntitiesRow>('final_entities')
      .where('entity_ref', entityRef)
      .select('entity_id')
      .first();
    if (!row) {
      throw new StitchPublicationSupersededError();
    }
    slotId = row.entity_id;
  } else {
    const [row] = await upsert.returning('entity_id');
    if (!row) {
      return 'abandoned';
    }
    slotId = row.entity_id;
  }
  const searchEntries =
    slotId === options.slotId
      ? options.searchEntries
      : options.searchEntries.map(e => ({ ...e, entity_id: slotId }));

  await syncSearchRows(tx, slotId, searchEntries);

  await finishPublication(options, slotId);
  return 'changed';
}

/**
 * Turns a live slot whose candidate is gone into a tombstone: clears the
 * body, removes its search rows and assigns a generation, all in one
 * publication. An already tombstoned slot is left alone.
 */
async function writeTombstone(options: {
  tx: Knex.Transaction;
  previousWinnerId: string;
  entityRef: string;
  slotId: string;
  stitchTicket: string;
  stitchLeaseExpiresAt: StitchLeaseExpiresAt;
}): Promise<'changed' | 'abandoned'> {
  const { tx, entityRef, slotId, stitchTicket } = options;
  const updated = await tx<DbFinalEntitiesRow>('final_entities')
    .where('entity_id', slotId)
    .where('entity_ref', entityRef)
    .whereNotNull('final_entity')
    .whereExists(
      tx<DbStitchQueueRow>('stitch_queue')
        .select(tx.raw('1'))
        .where('entity_ref', entityRef)
        .where('stitch_ticket', stitchTicket)
        .where('pending', false),
    )
    .update({
      final_entity: null,
      hash: '',
      winner_candidate_id: null,
      deleted_at: tx.fn.now(),
      last_updated_at: tx.fn.now(),
    });
  if (!updated) {
    return 'abandoned';
  }

  await tx<DbSearchRow>('search').where('entity_id', slotId).delete();
  await finishPublication(options, slotId);
  return 'changed';
}
