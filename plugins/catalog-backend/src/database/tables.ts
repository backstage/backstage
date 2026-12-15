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

export type DbPageInfo =
  | {
      hasNextPage: false;
    }
  | {
      hasNextPage: true;
      endCursor: string;
    };

export type DbLocationsRow = {
  id: string;
  type: string;
  target: string;
  /**
   * The entity ref of the corresponding Location kind entity, e.g.
   * `location:default/generated-<sha1hex>`. The internal bootstrap location
   * row uses an empty string as a placeholder.
   */
  location_entity_ref: string;
};

/**
 * Represents the refresh_state table.
 *
 * @remarks
 *
 * Every unique entity ref emitted by a provider or a parent entity becomes a
 * row in this table, even before processing has started on it. The actual final
 * data, after processing and stitching completes, is instead in the
 * final_entities table.
 *
 * Datetime columns are both string and Date, because different database engines
 * return them in different forms on the client side.
 */
export type DbRefreshStateRow = {
  /**
   * The unique ID of the entity. This is different to the entity ref, in that
   * it gets regenerated randomly each time a row is added to the table, no
   * matter what the original entity data was.
   */
  entity_id: string;
  /**
   * The entity string ref (on lowercase kind:namespace/name form)
   */
  entity_ref: string;
  /**
   * The JSON of the raw entity, as it was received from the entity provider.
   */
  unprocessed_entity: string;
  /**
   * A stable hash of the unprocessed entity, used to detect changed/unchanged
   * data for a given entity over time.
   */
  unprocessed_hash?: string;
  /**
   * The JSON of the processed entity (if processing has run yet on it).
   */
  processed_entity?: string;
  /**
   * A stable hash of the processed entity AND all other emitted things during
   * processing, such as relations.
   */
  result_hash?: string;
  /**
   * Per-entity cached data on JSON form. This is read and written by processors
   * who wish to leverage this feature.
   */
  cache?: string;
  /**
   * The next point in time that this entity is due for processing. This
   * continuously gets moved forward as items are picked up for processing.
   */
  next_update_at: string | Date;
  /**
   * The last time that this entity was emitted by somebody (the entity provider
   * or a parent entity).
   *
   * @remarks
   *
   * Don't rely on this column more than at most as being loosely informative.
   * Its semantics aren't fully settled yet.
   */
  last_discovery_at: string | Date;
  /**
   * A JSON serialized array of errors (if any) encountered during processing.
   */
  errors?: string;
  /**
   * A conflict detection/resolution key for the entity.
   *
   * @remarks
   *
   * The exact value semantics differs, but may for example be a URL pointing to
   * where the entity was sourced from. If a "competing" provider or parent
   * entity tries to emit an entity that has the same entity ref but a different
   * location key, a conflict is detected (you aren't allowed to "trample" over
   * a previously existing entity).
   *
   * Some providers may choose to emit entities with no location key set at all.
   * This is a signal that it's only loosely claimed, and that any other
   * competing provider/parent is allowed to overwrite and claim it as theirs
   * instead.
   */
  location_key?: string;
};

export type DbRefreshKeysRow = {
  entity_id: string;
  key: string;
};

export type DbRefreshStateReferencesRow = {
  source_key?: string;
  source_entity_ref?: string;
  target_entity_ref: string;
};

export type DbRelationsRow = {
  originating_entity_id: string;
  source_entity_ref: string;
  target_entity_ref: string;
  type: string;
};

export type DbFinalEntitiesRow = {
  /** Internal publication bookkeeping; null for legacy/untracked rows. */
  generation?: string | number | null;
  /**
   * A stable internal slot ID for the entity ref. It starts out equal to the
   * first candidate's `refresh_state.entity_id`, but is kept when the entity
   * is deleted and created again, so it must not be used as the entity UID.
   * It is not a foreign key to `refresh_state`, so never join the two on it;
   * see `winner_candidate_id` for the published candidate. The `search` table
   * and its indexes refer to this column, which is why it keeps its old name
   * rather than being renamed to something like `slot_id`.
   */
  entity_id: string;
  hash: string;
  /** Null for a tombstone; this is the only test of whether the entity exists. */
  final_entity?: string | null;
  last_updated_at?: string | Date;
  /** When the row was last tombstoned; informational only. */
  deleted_at?: string | Date | null;
  /**
   * The `refresh_state.entity_id` of the candidate whose body is published,
   * which is also its `metadata.uid`. Null for tombstones, and on live rows
   * written by older code, where the winner is `entity_id` itself. Read it as
   * `COALESCE(winner_candidate_id, entity_id)` on live rows. There is no
   * foreign key, so it can briefly point at a deleted candidate.
   */
  winner_candidate_id?: string | null;
  entity_ref: string;
};

/**
 * Represents the entity_change_subscriptions table.
 */
export type DbEntityChangeSubscriptionsRow = {
  subscription_id: string;
  /** Changes if the subscription is deleted and created again. */
  instance_id: string;
  /** The principal that created the subscription, and may use it. */
  owner: string;
  created_at: string | number | Date;
  active_at: string | number | Date;
  state: 'idle' | 'waiting';
  ack_id: string | null;
  ack_timeout_at: string | number | Date | null;
  last_sent_generation: string | number;
  /** Set if the batch that was last sent ended within a generation. */
  last_sent_entity_ref: string | null;
  last_acknowledged_generation: string | number;
  /** Set if the acknowledged position is within a generation. */
  last_acknowledged_entity_ref: string | null;
  /** JSON array of entity refs to limit reads to, or null for all. */
  entity_refs: string | null;
};

/**
 * Represents the stitch_queue table.
 *
 * @remarks
 *
 * Each row represents pending stitch work for an entity. A completed attempt
 * removes the row only if both its ticket and captured lease still match.
 * Failed attempts leave the row available for retry after the lease expires.
 */
export type DbStitchQueueRow = {
  /** Failed attempts since the latest stitch request, used for claim backoff. */
  failure_count: number;
  /**
   * The entity ref that needs stitching (primary key).
   */
  entity_ref: string;
  /**
   * A random value replaced by every new stitch request and every claim or
   * reclaim. Used for request versioning and optimistic claim fencing: an
   * updated worker's claim supersedes any previous attempt, even without a
   * new request. Completion requires both this ticket and the captured lease
   * to match before deleting the row.
   */
  stitch_ticket: string;
  /**
   * The point in time when this entity should next be stitched.
   *
   * @remarks
   *
   * A new queue row starts at the current time. Requests for an existing row
   * replace its ticket but preserve this timestamp, so they do not interrupt
   * an active lease.
   *
   * When the stitch loop runs and picks up an entity, this timestamp is not
   * immediately reset. It's instead moved forward in time by a certain amount,
   * which means that if the stitcher for some reason fails (eg if the process
   * crashes or gets shut down), the entity will be picked up again in the
   * future.
   *
   * Completion deletes the row when both the ticket and captured lease match,
   * including when an attempt is abandoned because the entity is missing or
   * unprocessed. A changed ticket with the same lease makes the row immediately
   * eligible for a follow-up; a changed lease is left untouched. The lease guard
   * also protects reclaims by old workers that do not replace the ticket.
   */
  next_stitch_at: string | Date;
};

export type DbSearchRow = {
  entity_id: string;
  key: string;
  original_value: string | null;
  value: string | null;
};
