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

import {
  HydratedRefreshState,
  RefreshState,
  UnprocessedEntitiesRequest,
  UnprocessedEntitiesResponse,
} from './types';
import { Knex } from 'knex';
import {
  HttpAuthService,
  HttpRouterService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import Router from 'express-promise-router';
import type { Request } from 'express';

import {
  AuthorizeResult,
  BasicPermission,
} from '@backstage/plugin-permission-common';
import {
  unprocessedEntitiesDeletePermission,
  unprocessedEntitiesReadPermission,
} from '@backstage/plugin-catalog-unprocessed-entities-common';
import { NotAllowedError } from '@backstage/errors';

/**
 * Module providing Unprocessed Entities API endpoints
 *
 * @internal
 */
export class UnprocessedEntitiesModule {
  private readonly moduleRouter;

  private readonly httpAuth: HttpAuthService;

  private readonly database: Knex;
  private knownColumns?: { deletedAt: boolean; winner: boolean };
  private candidateOwnershipDetected = false;
  private readonly router: Pick<HttpRouterService, 'use'>;
  private readonly permissions: PermissionsService;

  private constructor(
    database: Knex,
    router: Pick<HttpRouterService, 'use'>,
    permissions: PermissionsService,
    httpAuth: HttpAuthService,
  ) {
    this.database = database;
    this.router = router;
    this.permissions = permissions;
    this.moduleRouter = Router();
    this.router.use(this.moduleRouter);

    this.httpAuth = httpAuth;
  }

  static create(options: {
    router: Pick<HttpRouterService, 'use'>;
    database: Knex;
    permissions: PermissionsService;
    httpAuth: HttpAuthService;
  }) {
    return new UnprocessedEntitiesModule(
      options.database,
      options.router,
      options.permissions,
      options.httpAuth,
    );
  }

  private async unprocessed(
    request: UnprocessedEntitiesRequest,
  ): Promise<UnprocessedEntitiesResponse> {
    if (request.reason === 'pending') {
      return {
        type: 'pending',
        entities: await this.pending(request.owner),
      };
    }
    return {
      type: 'failed',
      entities: await this.failed(request.owner),
    };
  }

  private hydrateRefreshState(r: RefreshState): HydratedRefreshState {
    return {
      ...r,
      unprocessed_entity: JSON.parse(r.unprocessed_entity),
      ...(r.processed_entity && {
        processed_entity: JSON.parse(r.processed_entity),
      }),
      ...(r.errors && { errors: JSON.parse(r.errors) }),
      ...(r.cache && { cache: JSON.parse(r.cache) }),
    };
  }

  /**
   * The tombstone columns only exist once the catalog backend has run its
   * migrations, which may be a different version than this module, or may
   * not have happened yet. Until then, a final row always belongs to the
   * candidate with the same ID.
   */
  private async finalEntityColumns(): Promise<{
    deletedAt: boolean;
    winner: boolean;
  }> {
    if (this.knownColumns) {
      return this.knownColumns;
    }
    const [deletedAt, winner] = await Promise.all([
      this.database.schema.hasColumn('final_entities', 'deleted_at'),
      this.database.schema.hasColumn('final_entities', 'winner_candidate_id'),
    ]);
    const columns = { deletedAt, winner };
    if (deletedAt && winner) {
      this.knownColumns = columns;
    }
    return columns;
  }

  private async hasCandidateOwnership(): Promise<boolean> {
    // Only cache positive results since the catalog may migrate at runtime.
    if (
      !this.candidateOwnershipDetected &&
      (await this.database.schema.hasColumn(
        'refresh_state',
        'unprocessed_entity_hash',
      ))
    ) {
      this.candidateOwnershipDetected = true;
    }
    return this.candidateOwnershipDetected;
  }

  private async candidateFields() {
    const hasCandidateOwnership = await this.hasCandidateOwnership();
    return [
      'refresh_state.entity_id',
      'refresh_state.entity_ref',
      'refresh_state.unprocessed_entity',
      hasCandidateOwnership
        ? 'refresh_state.unprocessed_entity_hash as unprocessed_hash'
        : 'refresh_state.unprocessed_hash',
      'refresh_state.processed_entity',
      'refresh_state.result_hash',
      'refresh_state.cache',
      'refresh_state.next_update_at',
      'refresh_state.last_discovery_at',
      'refresh_state.errors',
      'refresh_state.location_key',
    ];
  }

  /** The candidate that a final row was last published for. */
  private finalEntityOwner(winner: boolean): string {
    return winner
      ? 'COALESCE(final_entities.winner_candidate_id, final_entities.entity_id)'
      : 'final_entities.entity_id';
  }

  private async pending(owner?: string): Promise<HydratedRefreshState[]> {
    const columns = await this.finalEntityColumns();
    const db = this.database;
    // A live winner covers all siblings of the same ref. A tombstone or
    // a publication left behind by a deleted predecessor does not.
    const published = db('final_entities')
      .select(db.raw('1'))
      .innerJoin(
        'refresh_state as winner',
        db.raw(`winner.entity_id = ${this.finalEntityOwner(columns.winner)}`),
      )
      .whereRaw('final_entities.entity_ref = candidate.entity_ref')
      .modify(q => {
        if (columns.deletedAt) {
          q.whereNull('final_entities.deleted_at');
        }
      });
    const pendingIds = db('refresh_state as candidate')
      .select('candidate.entity_id')
      .whereNotExists(published);

    const res = (
      await db('refresh_state')
        .select(await this.candidateFields())
        .whereIn('refresh_state.entity_id', pendingIds)
    ).map(this.hydrateRefreshState);
    if (owner) {
      return res.filter(r => r.unprocessed_entity.spec?.owner === owner);
    }

    return res;
  }

  private async failed(owner?: string): Promise<HydratedRefreshState[]> {
    const columns = await this.finalEntityColumns();
    const res: HydratedRefreshState[] = (
      await this.database('refresh_state')
        .select(await this.candidateFields())
        .innerJoin(
          'final_entities',
          'final_entities.entity_ref',
          'refresh_state.entity_ref',
        )
        .whereNull('final_entities.final_entity')
        .modify(q => {
          if (columns.deletedAt) {
            q.whereNull('final_entities.deleted_at');
          }
        })
        .whereRaw(
          `${this.finalEntityOwner(columns.winner)} = refresh_state.entity_id`,
        )
    ).map(this.hydrateRefreshState);
    if (owner) {
      return res.filter(r => r.unprocessed_entity.spec?.owner === owner);
    }

    return res;
  }

  registerRoutes() {
    const isRequestAuthorized = async (
      req: Request,
      permission: BasicPermission,
    ): Promise<boolean> => {
      const decision = (
        await this.permissions.authorize([{ permission }], {
          credentials: await this.httpAuth.credentials(req),
        })
      )[0];

      return decision.result !== AuthorizeResult.DENY;
    };

    this.moduleRouter
      .get('/entities/unprocessed/failed', async (req, res) => {
        const authorized = await isRequestAuthorized(
          req,
          unprocessedEntitiesReadPermission,
        );
        if (!authorized) {
          throw new NotAllowedError('Unauthorized');
        }

        return res.json(
          await this.unprocessed({
            reason: 'failed',
            owner:
              typeof req.query.owner === 'string' ? req.query.owner : undefined,
          }),
        );
      })
      .get('/entities/unprocessed/pending', async (req, res) => {
        const authorized = await isRequestAuthorized(
          req,
          unprocessedEntitiesReadPermission,
        );
        if (!authorized) {
          throw new NotAllowedError('Unauthorized');
        }

        return res.json(
          await this.unprocessed({
            reason: 'pending',
            owner:
              typeof req.query.owner === 'string' ? req.query.owner : undefined,
          }),
        );
      })
      .delete(
        '/entities/unprocessed/delete/:entity_id',
        async (request, response) => {
          const authorized = await isRequestAuthorized(
            request,
            unprocessedEntitiesDeletePermission,
          );

          if (!authorized) {
            throw new NotAllowedError('Unauthorized');
          }

          if (await this.hasCandidateOwnership()) {
            throw new NotAllowedError(
              'Direct deletion of unprocessed entities is disabled for this catalog schema. Remove the entity at its source instead.',
            );
          }

          await this.database('refresh_state')
            .where({ entity_id: request.params.entity_id })
            // Require the legacy column even if migration raced the check above.
            .whereRaw(
              '(refresh_state.unprocessed_hash IS NULL OR refresh_state.unprocessed_hash IS NOT NULL)',
            )
            .delete();

          response.status(204).send();
        },
      );
  }
}
