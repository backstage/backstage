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
const READINESS_RECHECK_MS = 60_000;

/**
 * The search_documents table: whether queries may use it, and the background
 * task that fills it in.
 *
 * The stitcher writes a document for every entity it publishes. The
 * background task writes one for every published entity that has none, or
 * one of an older format version. Queries use the table once
 * `catalog.experimental.documentQueries` is enabled and no such entity is
 * left. Once ready it stays ready until the next restart, since a new format
 * version only arrives with a new deployment.
 */
export class SearchDocuments {
  readonly #knex: Knex;
  readonly #logger: LoggerService;
  readonly #enabled: boolean;
  #ready = false;
  #checkedAt = 0;
  #checking: Promise<boolean> | undefined;

  static fromConfig(
    config: Config,
    options: { knex: Knex; logger: LoggerService },
  ): SearchDocuments {
    return new SearchDocuments({
      ...options,
      enabled:
        config.getOptionalBoolean('catalog.experimental.documentQueries') ??
        false,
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
   * Whether queries should use the search_documents table right now.
   */
  async isActive(): Promise<boolean> {
    if (!this.#enabled) {
      return false;
    }
    if (this.#ready) {
      return true;
    }
    if (Date.now() - this.#checkedAt < READINESS_RECHECK_MS) {
      return false;
    }
    this.#checking ??= this.#checkReady().finally(() => {
      this.#checking = undefined;
    });
    return this.#checking;
  }

  async #checkReady(): Promise<boolean> {
    this.#checkedAt = Date.now();
    const pending = await this.#pendingEntityIds(1);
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
  start(scheduler: SchedulerService): () => void {
    if (!this.#enabled) {
      return () => {};
    }
    const abortController = new AbortController();
    scheduler.scheduleTask({
      id: 'catalog_search_document_backfill',
      frequency: { seconds: 30 },
      timeout: { minutes: 10 },
      signal: abortController.signal,
      fn: async () => {
        try {
          const written = await this.backfill(abortController.signal);
          if (written > 0) {
            this.#logger.info(`Wrote ${written} search documents`);
          }
        } catch (error) {
          this.#logger.warn('Failed to write search documents', error);
        }
      },
    });
    return () => abortController.abort();
  }

  /**
   * Writes search documents for entities that need one, in batches, until
   * none are left or the signal aborts. Returns the number written.
   */
  async backfill(signal?: AbortSignal): Promise<number> {
    let written = 0;
    let after = '';
    while (!signal?.aborted) {
      const ids = await this.#pendingEntityIds(BATCH_SIZE, after);
      if (ids.length === 0) {
        break;
      }
      after = ids[ids.length - 1];
      const rows = await this.#knex<DbSearchRow>('search')
        .whereIn('entity_id', ids)
        .select('entity_id', 'key', 'value', 'original_value');
      const byEntity = new Map<string, DbSearchRow[]>(ids.map(id => [id, []]));
      for (const row of rows) {
        byEntity.get(row.entity_id)?.push(row);
      }
      await backfillSearchDocuments(
        this.#knex,
        [...byEntity].map(([entityId, searchRows]) => ({
          entityId,
          searchRows,
        })),
      );
      written += ids.length;
    }
    return written;
  }

  /** Published entities without a current search document, in ID order. */
  async #pendingEntityIds(limit: number, after = ''): Promise<string[]> {
    const rows = await this.#knex('final_entities')
      .leftJoin(
        'search_documents',
        'search_documents.entity_id',
        'final_entities.entity_id',
      )
      .whereNotNull('final_entities.final_entity')
      .where('final_entities.entity_id', '>', after)
      .where(inner =>
        inner
          .whereNull('search_documents.entity_id')
          .orWhere(
            'search_documents.doc_version',
            '<',
            SEARCH_DOCUMENT_VERSION,
          ),
      )
      .orderBy('final_entities.entity_id')
      .limit(limit)
      .select('final_entities.entity_id');
    return rows.map((r: { entity_id: string }) => r.entity_id);
  }
}
