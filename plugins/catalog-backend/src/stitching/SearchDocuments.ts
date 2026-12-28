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

import { LoggerService, SchedulerService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { Knex } from 'knex';
import { SEARCH_DOCUMENT_VERSION } from '../database/operations/stitcher/buildEntityDocument';
import {
  backfillSearchDocuments,
  hasSearchDocuments,
} from '../database/operations/stitcher/writeSearchDocument';
import { DbSearchRow } from '../database/tables';

const BATCH_SIZE = 500;
const MAX_CONSECUTIVE_FAILURES = 3;
const SCAN_WINDOW = 5_000;
const READINESS_RECHECK_MS = 60_000;
// A full pass reads both tables, so once one finds nothing to write, wait
// longer before the next
const IDLE_PASS_INTERVAL_MS = 10 * 60_000;

/**
 * The `search_documents` table: whether queries may use it, and the background
 * task that fills it in. All of it only happens while
 * `catalog.experimental.documentQueries` is enabled, on PostgreSQL.
 *
 * The stitcher writes a document for every entity it publishes. A trigger
 * deletes the document of an entity that is published by any other writer,
 * such as an older version of the catalog during a rolling deployment or a
 * replica with the feature disabled, so a document never describes anything
 * but the published version of its entity: such an entity is left out of
 * document queries until it has a document again. The background task writes
 * one for every published entity whose document is missing, of an older
 * format version, or (should the trigger be missing) built from another hash.
 *
 * Once a full pass finds nothing to write, the task only checks for missing
 * documents, which is cheaper, and makes another full pass when there are
 * some, or ten minutes later.
 *
 * Queries use the table once no published entity is left with a missing or
 * outdated document. It then stays ready until the next restart, since a new
 * format version only arrives with a new deployment.
 */
export class SearchDocuments {
  readonly #knex: Knex;
  readonly #logger: LoggerService;
  readonly #enabled: boolean;
  #ready = false;
  #checkedAt = 0;
  #checking: Promise<boolean> | undefined;
  #idleUntil = 0;

  /** Whether the feature is enabled in the configuration. */
  static isEnabled(config: Config): boolean {
    return (
      config.getOptionalBoolean('catalog.experimental.documentQueries') ?? false
    );
  }

  static fromConfig(
    config: Config,
    options: { knex: Knex; logger: LoggerService },
  ): SearchDocuments {
    return new SearchDocuments({
      ...options,
      enabled: SearchDocuments.isEnabled(config),
    });
  }

  constructor(options: {
    knex: Knex;
    logger: LoggerService;
    enabled: boolean;
  }) {
    this.#knex = options.knex;
    this.#logger = options.logger;
    this.#enabled = options.enabled && hasSearchDocuments(options.knex);
  }

  /**
   * Whether queries should use the `search_documents` table right now.
   */
  isActive(): boolean {
    // Each replica must check for itself, since the backfill runs globally.
    // Keep serving from search while the check scans the catalog.
    if (this.#enabled && !this.#ready) {
      void this.checkReadiness();
    }
    return this.#ready;
  }

  /** Start or join this replica's readiness check, at most once a minute. */
  async checkReadiness(): Promise<boolean> {
    if (this.#checking) {
      return this.#checking;
    }
    if (
      !this.#enabled ||
      this.#ready ||
      Date.now() - this.#checkedAt < READINESS_RECHECK_MS
    ) {
      return this.#ready;
    }
    this.#checking = this.#checkReady()
      .catch(error => {
        this.#logger.warn('Failed to check search document readiness', error);
        return false;
      })
      .finally(() => {
        this.#checking = undefined;
      });
    return this.#checking;
  }

  async #checkReady(): Promise<boolean> {
    this.#checkedAt = Date.now();
    const pending = await this.#pendingEntityIds(1, true);
    if (pending.length === 0) {
      this.#ready = true;
      this.#logger.info(
        'All entities have a current search document, using them for queries',
      );
    }
    return this.#ready;
  }

  /**
   * Starts the background task, if enabled. Returns a function that stops it.
   */
  async start(scheduler: SchedulerService): Promise<() => void> {
    if (!this.#enabled) {
      return () => {};
    }
    const abortController = new AbortController();
    await scheduler.scheduleTask({
      id: 'catalog_search_document_backfill',
      frequency: { seconds: 30 },
      timeout: { minutes: 10 },
      signal: abortController.signal,
      fn: async signal => {
        if (signal.aborted) {
          return;
        }
        if (
          Date.now() < this.#idleUntil &&
          (await this.#pendingEntityIds(1)).length === 0
        ) {
          return;
        }
        const written = await this.backfill(signal);
        if (written > 0) {
          this.#logger.info(`Wrote ${written} search documents`);
        } else if (!signal.aborted) {
          this.#idleUntil = Date.now() + IDLE_PASS_INTERVAL_MS;
        }
      },
    });
    return () => abortController.abort();
  }

  /**
   * Writes search documents for entities that need one, in batches, until
   * none are left or the signal aborts. Returns the number written, or throws
   * the first batch error after giving later batches a chance to progress.
   */
  async backfill(signal?: AbortSignal): Promise<number> {
    let written = 0;
    let firstError: unknown;
    let consecutiveFailures = 0;
    let after: string | undefined = '';
    const queue: string[] = [];
    while (!signal?.aborted) {
      // Drain even partial batches before scanning on, so sparse repairs
      // make progress when the scheduler cancels a long pass.
      if (queue.length === 0) {
        if (after === undefined) {
          break;
        }
        const scanned = await this.#scanWindow(after);
        queue.push(...scanned.pending);
        after = scanned.last;
        continue;
      }
      const ids = queue.splice(0, BATCH_SIZE);
      try {
        written += await this.#backfillBatch(ids, signal);
        consecutiveFailures = 0;
      } catch (error) {
        // Leave failed IDs for the next pass, but don't hammer a failing database.
        firstError ??= error;
        if (++consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          break;
        }
      }
    }
    if (firstError) {
      throw firstError;
    }
    return written;
  }

  async #backfillBatch(ids: string[], signal?: AbortSignal): Promise<number> {
    // The hash and the search rows of each entity in one statement, so
    // that they are from the same publication
    const rows: Array<DbSearchRow & { hash: string }> = await this.#knex(
      'final_entities',
    )
      .leftJoin('search', 'search.entity_id', 'final_entities.entity_id')
      .whereIn('final_entities.entity_id', ids)
      .whereNotNull('final_entities.final_entity')
      .select({
        entity_id: 'final_entities.entity_id',
        hash: 'final_entities.hash',
        key: 'search.key',
        value: 'search.value',
        original_value: 'search.original_value',
      });
    if (signal?.aborted) {
      return 0;
    }
    const byEntity = new Map<
      string,
      { entityId: string; hash: string; searchRows: DbSearchRow[] }
    >();
    for (const { hash, ...row } of rows) {
      let entry = byEntity.get(row.entity_id);
      if (!entry) {
        entry = { entityId: row.entity_id, hash, searchRows: [] };
        byEntity.set(row.entity_id, entry);
      }
      if (row.key !== null) {
        entry.searchRows.push(row);
      }
    }
    return backfillSearchDocuments(this.#knex, [...byEntity.values()]);
  }

  /**
   * Scans the next window of published entities in ID order, after the given
   * ID, and returns those without a current search document (missing, of an
   * older format version, or stale), along with the last ID scanned, or
   * undefined when the scan reached the end. Each scan only touches one
   * window of both tables, so that a full pass is linear in the number of
   * entities, rather than joining the whole tables once per batch.
   */
  async #scanWindow(
    after: string,
  ): Promise<{ pending: string[]; last: string | undefined }> {
    const window = this.#knex('final_entities')
      .whereNotNull('final_entity')
      .where('entity_id', '>', after)
      .orderBy('entity_id')
      .limit(SCAN_WINDOW)
      .select('entity_id', 'hash');
    const rows: Array<{ entity_id: string; pending: boolean }> =
      await this.#knex
        .from(window.as('w'))
        .leftJoin(
          'search_documents',
          'search_documents.entity_id',
          'w.entity_id',
        )
        .orderBy('w.entity_id')
        .select(
          'w.entity_id',
          this.#knex.raw(
            `(search_documents.entity_id is null
              or search_documents.doc_version < ?
              or search_documents.hash <> w.hash) as pending`,
            [SEARCH_DOCUMENT_VERSION],
          ),
        );
    return {
      pending: rows.filter(r => r.pending).map(r => r.entity_id),
      last:
        rows.length < SCAN_WINDOW ? undefined : rows[rows.length - 1].entity_id,
    };
  }

  /**
   * Published entities with a missing search document, or one of an older
   * format version. Check hashes on activation, not on every idle tick.
   */
  async #pendingEntityIds(
    limit: number,
    checkHashes = false,
  ): Promise<string[]> {
    const rows = await this.#knex('final_entities')
      .leftJoin(
        'search_documents',
        'search_documents.entity_id',
        'final_entities.entity_id',
      )
      .whereNotNull('final_entities.final_entity')
      .where(inner => {
        inner
          .whereNull('search_documents.entity_id')
          .orWhere(
            'search_documents.doc_version',
            '<',
            SEARCH_DOCUMENT_VERSION,
          );
        if (checkHashes) {
          inner.orWhereRaw(
            'search_documents.hash is distinct from final_entities.hash',
          );
        }
      })
      .limit(limit)
      .select('final_entities.entity_id');
    return rows.map((r: { entity_id: string }) => r.entity_id);
  }
}
