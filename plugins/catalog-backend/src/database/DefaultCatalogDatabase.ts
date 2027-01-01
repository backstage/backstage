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

import { NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import {
  CatalogDatabase,
  ListAncestorsOptions,
  ListAncestorsResult,
  RefreshOptions,
  Transaction,
} from './types';
import { DbRefreshStateRow } from './tables';
import { rethrowError } from './conversion';
import { MAX_ANCESTOR_DEPTH, processingSchedule } from './util';
import { LoggerService } from '@backstage/backend-plugin-api';

export class DefaultCatalogDatabase implements CatalogDatabase {
  constructor(
    private readonly options: {
      database: Knex;
      logger: LoggerService;
    },
  ) {}

  async transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    try {
      let result: T | undefined = undefined;

      await this.options.database.transaction(
        async tx => {
          // We can't return here, as knex swallows the return type in case the transaction is rolled back:
          // https://github.com/knex/knex/blob/e37aeaa31c8ef9c1b07d2e4d3ec6607e557d800d/lib/transaction.js#L136
          result = await fn(tx);
        },
        {
          // If we explicitly trigger a rollback, don't fail.
          doNotRejectOnRollback: true,
        },
      );

      return result!;
    } catch (e) {
      this.options.logger.debug(`Error during transaction, ${e}`);
      throw rethrowError(e);
    }
  }

  async listAncestors(
    txOpaque: Transaction,
    options: ListAncestorsOptions,
  ): Promise<ListAncestorsResult> {
    const tx = txOpaque as Knex.Transaction;
    const { entityRef } = options;
    const entityRefs = new Array<string>();

    // A cached ancestor ref may now belong to a different candidate.
    let candidateId: string | undefined;
    for (let depth = 0; depth <= MAX_ANCESTOR_DEPTH; depth += 1) {
      const candidate = await tx<DbRefreshStateRow>('refresh_state')
        .where(
          candidateId === undefined
            ? { entity_ref: entityRef.toLowerCase() }
            : { entity_id: candidateId },
        )
        .first('entity_ref', 'source_type', 'source_key', 'orphan');

      if (!candidate) {
        if (depth === 0) {
          throw new NotFoundError(
            `Entity ${entityRef.toLowerCase()} not found`,
          );
        }
        throw new NotFoundError(
          `Entity ${entityRef} has a broken parent reference chain at ${candidateId}`,
        );
      }
      if (depth > 0) {
        entityRefs.push(candidate.entity_ref);
      }
      if (candidate.orphan || candidate.source_type !== 'entity') {
        return { entityRefs };
      }
      candidateId = candidate.source_key;
    }
    throw new Error(
      `Unable to retrieve ancestors for ${entityRef}, exceeded maximum depth of ${MAX_ANCESTOR_DEPTH}`,
    );
  }

  async refresh(txOpaque: Transaction, options: RefreshOptions): Promise<void> {
    const tx = txOpaque as Knex.Transaction;
    const { entityRef } = options;

    const updateResult = await tx<DbRefreshStateRow>('refresh_state')
      .where({ entity_ref: entityRef.toLowerCase() })
      .update(processingSchedule(tx));
    if (updateResult === 0) {
      throw new NotFoundError(`Failed to schedule ${entityRef} for refresh`);
    }
  }
}
