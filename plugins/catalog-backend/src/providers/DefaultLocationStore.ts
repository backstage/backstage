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

import { Location } from '@backstage/catalog-client';
import { isDatabaseConflictError } from '@backstage/backend-plugin-api';
import { ConflictError, InputError, NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import {
  DbFinalEntitiesRow,
  DbLocationsRow,
  DbRefreshStateRow,
  DbSearchRow,
} from '../database/tables';
import { retryOnDeadlock } from '../database/util';
import { getEntityLocationRef } from '../processing/util';
import {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import {
  generateLocationEntityName,
  locationSpecToLocationEntity,
} from '../util/conversion';
import { LocationInput, LocationStore } from '../service/types';
import {
  ANNOTATION_ORIGIN_LOCATION,
  CompoundEntityRef,
  parseLocationRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import {
  CatalogScmEvent,
  CatalogScmEventsService,
} from '@backstage/plugin-catalog-node/alpha';
import { chunk, uniqBy } from 'lodash';
import parseGitUrl, { type GitUrl } from 'git-url-parse';
import { ScmEventHandlingConfig } from '../util/readScmEventHandlingConfig';
import {
  FilterPredicate,
  FilterPredicateValue,
} from '@backstage/filter-predicates';

export class DefaultLocationStore implements LocationStore, EntityProvider {
  private _connection: EntityProviderConnection | undefined;
  private readonly db: Knex;
  private readonly scmEvents: CatalogScmEventsService;
  private readonly scmEventHandlingConfig: ScmEventHandlingConfig;

  constructor(
    db: Knex,
    scmEvents: CatalogScmEventsService,
    scmEventHandlingConfig: ScmEventHandlingConfig,
  ) {
    this.db = db;
    this.scmEvents = scmEvents;
    this.scmEventHandlingConfig = scmEventHandlingConfig;
  }

  getProviderName(): string {
    return 'DefaultLocationStore';
  }

  async createLocation(
    input: LocationInput,
    options?: {
      onConflict?: 'refresh' | 'reject';
    },
  ): Promise<Location> {
    const inner: DbLocationsRow = {
      id: uuid(),
      type: input.type,
      target: input.target,
      location_entity_ref: stringifyEntityRef({
        kind: 'Location',
        namespace: 'default',
        name: generateLocationEntityName(),
      }),
    };

    // The unique index on type and target makes concurrent registrations of
    // the same target agree on a single row
    await this.#insertLocation(inner);
    const [location] = await this.#whereTargets(
      this.db<DbLocationsRow>('locations'),
      input.type,
      [input.target],
    ).select();
    if (!location) {
      // Deleted again right after a conflicting insert
      throw new ConflictError(
        `Location ${input.type}:${input.target} was concurrently modified`,
      );
    }

    const existed = location.id !== inner.id;
    if (existed && options?.onConflict !== 'refresh') {
      throw new ConflictError(
        `Location ${input.type}:${input.target} already exists`,
      );
    }

    // Always upsert the entity, even if the location already existed, to
    // recover from cases where the entity was inadvertently deleted.
    const entity = locationSpecToLocationEntity({
      location,
      locationEntityRef: location.location_entity_ref,
    });
    await this.connection.applyMutation({
      type: 'delta',
      added: [{ entity, locationKey: getEntityLocationRef(entity) }],
      removed: [],
    });

    if (existed) {
      // This is the "onConflict refresh" case, where a re-registration safely
      // tries to recover from a bad state.
      const entityRef = stringifyEntityRef(entity);
      await this.db<DbRefreshStateRow>('refresh_state')
        .where({ entity_ref: entityRef })
        .update({
          next_update_at: this.db.fn.now(),
          result_hash: '',
        });
    }

    return {
      id: location.id,
      type: location.type,
      target: location.target,
      entityRef: location.location_entity_ref,
    };
  }

  async listLocations(): Promise<Location[]> {
    return (await this.locations()).map(
      ({ id, type, target, location_entity_ref }) => ({
        id,
        type,
        target,
        entityRef: location_entity_ref,
      }),
    );
  }

  async queryLocations(options: {
    limit: number;
    afterId?: string;
    query?: FilterPredicate;
  }): Promise<{ items: Location[]; totalItems: number }> {
    let itemsQuery = this.db<DbLocationsRow>('locations').whereNot(
      'type',
      'bootstrap',
    );

    if (options.query) {
      itemsQuery = applyLocationFilterToQuery(
        this.db.client.config.client,
        itemsQuery,
        options.query,
      );
    }

    const countQuery = itemsQuery.clone().count('*', { as: 'count' });

    itemsQuery = itemsQuery.orderBy('id', 'asc');
    if (options.afterId !== undefined) {
      itemsQuery = itemsQuery.where('id', '>', options.afterId);
    }
    if (options.limit !== undefined) {
      itemsQuery = itemsQuery.limit(options.limit);
    }

    const [items, [{ count }]] = await Promise.all([itemsQuery, countQuery]);

    return {
      items: items.map(item => ({
        id: item.id,
        target: item.target,
        type: item.type,
        entityRef: item.location_entity_ref,
      })),
      totalItems: Number(count),
    };
  }

  async getLocation(id: string): Promise<Location> {
    const items = await this.db<DbLocationsRow>('locations')
      .where({ id })
      .select();

    if (!items.length) {
      throw new NotFoundError(`Found no location with ID ${id}`);
    }
    const { id: rowId, type, target, location_entity_ref } = items[0];
    return { id: rowId, type, target, entityRef: location_entity_ref };
  }

  async updateLocation(id: string, location: LocationInput): Promise<Location> {
    if (!this.connection) {
      throw new Error('location store is not initialized');
    }

    // The unique index on type and target rejects moving onto another location
    let row: DbLocationsRow | undefined;
    try {
      row = await this.#updateLocationRow(id, location);
    } catch (error) {
      if (isDatabaseConflictError(error)) {
        throw new ConflictError(
          `Location ${location.type}:${location.target} already exists`,
        );
      }
      throw error;
    }

    if (!row) {
      throw new NotFoundError(`Found no location with ID ${id}`);
    }

    await this.#applyLocationChanges([row], []);

    return {
      id: row.id,
      type: row.type,
      target: row.target,
      entityRef: row.location_entity_ref,
    };
  }

  async #updateLocationRow(
    id: string,
    location: LocationInput,
  ): Promise<DbLocationsRow | undefined> {
    // MySQL doesn't support UPDATE ... RETURNING. MySQL also reports 0 affected
    // rows when the new values are identical to the old ones, so we can't rely
    // on the row count to detect existence. Instead we SELECT to check existence
    // first and then UPDATE inside a transaction.
    let row: DbLocationsRow | undefined;
    if (this.db.client.config.client.includes('mysql')) {
      await this.db.transaction(async tx => {
        [row] = await tx<DbLocationsRow>('locations').where({ id }).select();
        if (!row) {
          return;
        }

        await tx<DbLocationsRow>('locations')
          .where({ id })
          .update({ type: location.type, target: location.target });
        row = { ...row, type: location.type, target: location.target };
      });
    } else {
      [row] = await this.db<DbLocationsRow>('locations')
        .where({ id })
        .update({ type: location.type, target: location.target })
        .returning('*');
    }
    return row;
  }

  async deleteLocation(id: string): Promise<void> {
    if (!this.connection) {
      throw new Error('location store is not initialized');
    }

    const deleted = await this.db.transaction(async tx => {
      const [location] = await tx<DbLocationsRow>('locations')
        .where({ id })
        .select();

      if (!location) {
        throw new NotFoundError(`Found no location with ID ${id}`);
      }

      await tx<DbLocationsRow>('locations').where({ id }).del();
      return location;
    });
    const entity = locationSpecToLocationEntity({
      location: deleted,
      locationEntityRef: deleted.location_entity_ref,
    });
    await this.connection.applyMutation({
      type: 'delta',
      added: [],
      removed: [{ entity, locationKey: getEntityLocationRef(entity) }],
    });
  }

  async getLocationByEntity(entityRef: CompoundEntityRef): Promise<Location> {
    const entityRefString = stringifyEntityRef(entityRef);

    // Search rows are keyed by the final entity's slot ID, which can differ
    // from the candidate's ID after the entity was deleted and re-created.
    const [entityRow] = await this.db<DbFinalEntitiesRow>('final_entities')
      .where({ entity_ref: entityRefString })
      .whereNotNull('final_entity')
      .select('entity_id')
      .limit(1);
    if (!entityRow) {
      throw new NotFoundError(`found no entity for ref ${entityRefString}`);
    }

    const [searchRow] = await this.db<DbSearchRow>('search')
      .where({
        entity_id: entityRow.entity_id,
        key: `metadata.annotations.${ANNOTATION_ORIGIN_LOCATION}`,
      })
      .select('original_value')
      .limit(1);
    if (!searchRow?.original_value) {
      throw new NotFoundError(
        `found no origin annotation for ref ${entityRefString}`,
      );
    }

    const { type, target } = parseLocationRef(searchRow.original_value);
    const [locationRow] = await this.#whereTargets(
      this.db<DbLocationsRow>('locations'),
      type,
      [target],
    ).select();

    if (!locationRow) {
      throw new NotFoundError(
        `Found no location with type ${type} and target ${target}`,
      );
    }

    return {
      id: locationRow.id,
      type: locationRow.type,
      target: locationRow.target,
      entityRef: locationRow.location_entity_ref,
    };
  }

  /**
   * Inserts a location, returning false if one with the same type and target
   * already exists.
   */
  async #insertLocation(row: DbLocationsRow): Promise<boolean> {
    try {
      await this.db<DbLocationsRow>('locations').insert(row);
      return true;
    } catch (error) {
      if (isDatabaseConflictError(error)) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Narrows a query to the locations with the given type and targets. Outside
   * of SQLite, the generated hash lets the unique index find them. The
   * database hashes the given targets too, the same way as the generated
   * column, so that both sides agree on the encoding.
   */
  #whereTargets<T extends {}>(
    query: Knex.QueryBuilder<DbLocationsRow, T>,
    type: string,
    targets: string[],
  ): Knex.QueryBuilder<DbLocationsRow, T> {
    const narrowed = query.where('type', '=', type).whereIn('target', targets);
    const client = this.db.client.config.client;
    if (client.includes('sqlite')) {
      return narrowed;
    }
    // Must match the generated column expression in the migration
    const hash = client.includes('mysql')
      ? 'md5(CONVERT(? USING utf8mb4))'
      : 'md5(?)';
    return narrowed.whereRaw(
      `target_hash IN (${targets.map(() => hash).join(', ')})`,
      targets,
    );
  }

  private get connection(): EntityProviderConnection {
    if (!this._connection) {
      throw new Error('location store is not initialized');
    }

    return this._connection;
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this._connection = connection;

    const locations = await this.locations();

    const entities = locations.map(location => {
      const entity = locationSpecToLocationEntity({
        location,
        locationEntityRef: location.location_entity_ref,
      });
      return { entity, locationKey: getEntityLocationRef(entity) };
    });

    await this.connection.applyMutation({
      type: 'full',
      entities,
    });

    if (
      this.scmEventHandlingConfig.unregister ||
      this.scmEventHandlingConfig.move
    ) {
      this.scmEvents.subscribe({ onEvents: this.#onScmEvents.bind(this) });
    }
  }

  private async locations(
    dbOrTx: Knex.Transaction | Knex = this.db,
  ): Promise<DbLocationsRow[]> {
    const locations = await dbOrTx<DbLocationsRow>('locations').select();
    return (
      locations
        // TODO(blam): We should create a mutation to remove this location for everyone
        // eventually when it's all done and dusted
        .filter(({ type }) => type !== 'bootstrap')
    );
  }

  // #region SCM event handling

  async #onScmEvents(events: CatalogScmEvent[]): Promise<void> {
    const exactLocationsToDelete = new Set<string>();
    const locationPrefixesToDelete = new Set<string>();
    const exactLocationsToMove = new Map<string, string>();
    const locationPrefixesToMove = new Map<string, string>();

    for (const event of events) {
      if (
        event.type === 'location.deleted' &&
        this.scmEventHandlingConfig.unregister
      ) {
        exactLocationsToDelete.add(event.url);
      } else if (
        event.type === 'location.moved' &&
        this.scmEventHandlingConfig.move
      ) {
        exactLocationsToMove.set(event.fromUrl, event.toUrl);
      } else if (
        event.type === 'repository.deleted' &&
        this.scmEventHandlingConfig.unregister
      ) {
        locationPrefixesToDelete.add(event.url);
      } else if (
        event.type === 'repository.moved' &&
        this.scmEventHandlingConfig.move
      ) {
        locationPrefixesToMove.set(event.fromUrl, event.toUrl);
      }
    }

    if (exactLocationsToDelete.size > 0) {
      const count = await this.#deleteLocationsByExactUrl(
        exactLocationsToDelete,
      );
      this.scmEvents.markEventActionTaken({
        count,
        action: 'delete',
      });
    }
    if (locationPrefixesToDelete.size > 0) {
      const count = await this.#deleteLocationsByUrlPrefix(
        locationPrefixesToDelete,
      );
      this.scmEvents.markEventActionTaken({
        count,
        action: 'delete',
      });
    }
    // Resolve every source before moving any of them. An explicit file move
    // takes precedence over a move of its enclosing repository.
    const moves = await this.#resolveRepositoryMoves(locationPrefixesToMove);
    for (const [from, to] of exactLocationsToMove) {
      moves.set(from, to);
    }
    if (moves.size) {
      const count = await this.#moveLocations(moves);
      if (count) {
        this.scmEvents.markEventActionTaken({ count, action: 'move' });
      }
    }
  }

  async #applyLocationChanges(
    added: DbLocationsRow[],
    removed: DbLocationsRow[],
  ) {
    const toEntity = (location: DbLocationsRow) =>
      locationSpecToLocationEntity({
        location,
        locationEntityRef: location.location_entity_ref,
      });
    await this.connection.applyMutation({
      type: 'delta',
      added: added.map(row => {
        const entity = toEntity(row);
        return { entity, locationKey: getEntityLocationRef(entity) };
      }),
      removed: removed.map(row => ({ entity: toEntity(row) })),
    });
  }

  async #moveLocations(moves: Map<string, string>): Promise<number> {
    const targets = new Set([...moves.keys(), ...moves.values()]);
    const move = () =>
      this.db.transaction(async tx => {
        const locations = new Map<string, DbLocationsRow>();
        for (const batch of chunk(Array.from(targets).sort(), 100)) {
          const rows = await this.#whereTargets(
            tx<DbLocationsRow>('locations'),
            'url',
            batch,
          )
            .orderBy('id')
            .forUpdate();
          for (const row of rows) {
            locations.set(row.target, row);
          }
        }

        const sources: DbLocationsRow[] = [];
        const removed: DbLocationsRow[] = [];
        const destinations = new Set(moves.values());
        // Free overlapping targets inside the transaction, e.g. A -> B and B -> C.
        for (const [from, to] of moves) {
          const row = locations.get(from);
          if (!row || from === to) {
            continue;
          }
          if (destinations.has(from)) {
            await tx<DbLocationsRow>('locations')
              .where({ id: row.id })
              .update({ target: `urn:uuid:${uuid()}` });
          }
          sources.push(row);
          locations.delete(from);
        }

        const moved: DbLocationsRow[] = [];
        for (const row of sources) {
          const target = moves.get(row.target)!;
          if (locations.has(target)) {
            // An independent registration at the destination takes precedence.
            await tx<DbLocationsRow>('locations')
              .where({ id: row.id })
              .delete();
            removed.push(row);
          } else {
            await tx<DbLocationsRow>('locations')
              .where({ id: row.id })
              .update({ target });
            const updated = { ...row, target };
            locations.set(target, updated);
            moved.push(updated);
          }
        }
        return { moved, removed };
      });

    // Each destination can be registered independently after the lookup.
    // Retry the whole batch, but bound retries in case of persistent conflicts.
    let retries = new Set(moves.values()).size;
    for (;;) {
      let result;
      try {
        result = await retryOnDeadlock(move, this.db);
      } catch (error) {
        if (!isDatabaseConflictError(error) || retries === 0) {
          throw error;
        }
        retries--;
        continue;
      }
      await this.#publishMoves(result.moved, result.removed);
      return result.moved.length + result.removed.length;
    }
  }

  async #publishMoves(
    initialMoves: DbLocationsRow[],
    initialRemovals: DbLocationsRow[],
  ) {
    let moved = initialMoves;
    let removed = initialRemovals;
    // Another instance can commit and publish a later move or deletion while
    // this delta is in flight. Reconcile only registrations that changed.
    while (moved.length || removed.length) {
      await this.#applyLocationChanges(moved, removed);
      const changed: DbLocationsRow[] = [];
      const deleted: DbLocationsRow[] = [];
      for (const batch of chunk(moved, 100)) {
        const rows = await this.db<DbLocationsRow>('locations').whereIn(
          'id',
          batch.map(row => row.id),
        );
        const current = new Map(rows.map(row => [row.id, row]));
        for (const row of batch) {
          const latest = current.get(row.id);
          if (!latest) {
            deleted.push(row);
          } else if (latest.target !== row.target || latest.type !== row.type) {
            changed.push(latest);
          }
        }
      }
      moved = changed;
      removed = deleted;
    }
  }

  async #deleteLocationsByExactUrl(urls: Iterable<string>): Promise<number> {
    let count = 0;

    for (const batch of chunk(Array.from(urls), 100)) {
      const rows = await this.#whereTargets(
        this.db<DbLocationsRow>('locations'),
        'url',
        batch,
      ).select();

      if (rows.length) {
        count += await this.#deleteLocations(rows);
      }
    }

    return count;
  }

  async #deleteLocationsByUrlPrefix(urls: Iterable<string>): Promise<number> {
    const matches = await this.#findLocationsByPrefixOrExactMatch(urls);
    return this.#deleteLocations(matches.map(l => l.row));
  }

  async #resolveRepositoryMoves(
    urlPrefixes: Map<string, string>,
  ): Promise<Map<string, string>> {
    const moves = new Map<string, string>();

    for (const [fromPrefix, toPrefix] of urlPrefixes) {
      if (fromPrefix === toPrefix) {
        continue;
      }

      if (fromPrefix.match(/[?#]/) || toPrefix.match(/[?#]/)) {
        // TODO(freben): We can't yet support complex URL locations where e.g.
        // the path can be anywhere in the URL including in the query or hash
        // part. The code below currently assumes that we can use simple
        // substring operations.
        continue;
      }

      const matches = await this.#findLocationsByPrefixOrExactMatch([
        fromPrefix,
      ]);
      for (const { row } of matches) {
        const remainder = row.target
          .slice(fromPrefix.length)
          .replace(/^\/+/, '');
        moves.set(
          row.target,
          remainder ? `${toPrefix.replace(/\/+$/, '')}/${remainder}` : toPrefix,
        );
      }
    }

    return moves;
  }

  async #deleteLocations(rows: DbLocationsRow[]): Promise<number> {
    const removed: DbLocationsRow[] = [];
    for (const batch of chunk(rows, 100)) {
      // A move keeps the registration ID. Only delete rows still at the
      // original URL once we hold the lock.
      const remove = () =>
        this.db.transaction(async tx => {
          const current = await tx<DbLocationsRow>('locations')
            .where('type', 'url')
            .whereIn(
              ['id', 'target'],
              batch.map(row => [row.id, row.target]),
            )
            .orderBy('id')
            .forUpdate();
          if (current.length) {
            await tx('locations')
              .whereIn(
                'id',
                current.map(row => row.id),
              )
              .delete();
          }
          return current;
        });
      removed.push(...(await retryOnDeadlock(remove, this.db)));
    }
    if (removed.length) {
      await this.#applyLocationChanges([], removed);
    }
    return removed.length;
  }

  /**
   * Given a "base" URL prefix, find all locations that are for paths at or
   * below it.
   *
   * For example, given a base URL prefix of
   * "https://github.com/backstage/backstage/blob/master/plugins", it will match
   * locations inside the plugins directory, and nowhere else.
   */
  async #findLocationsByPrefixOrExactMatch(
    urls: Iterable<string>,
  ): Promise<Array<{ row: DbLocationsRow; parsed: GitUrl }>> {
    const result = new Array<{ row: DbLocationsRow; parsed: GitUrl }>();

    for (const url of urls) {
      let base: GitUrl;
      try {
        base = parseGitUrl(url);
      } catch (error) {
        throw new Error(`Invalid URL prefix, could not parse: ${url}`);
      }

      if (!base.owner || !base.name) {
        throw new Error(
          `Invalid URL prefix, missing owner or repository: ${url}`,
        );
      }

      const pathPrefix =
        base.filepath === '' || base.filepath.endsWith('/')
          ? base.filepath
          : `${base.filepath}/`;

      const rows = await this.db<DbLocationsRow>('locations')
        .where('type', '=', 'url')
        // Initial rough pruning to not have to go through them all
        .where('target', 'like', `%${base.owner}%`)
        .where('target', 'like', `%${base.name}%`)
        .select();

      result.push(
        ...rows.flatMap(row => {
          try {
            // We do this pretty explicit set of checks because we want to support
            // providers that have a URL format where the path isn't necessarily at
            // the end of the URL string (e.g. in the query part). Some of these may
            // be empty strings etc, but that's fine as long as they parse to the
            // same thing as above.
            const candidate = parseGitUrl(row.target);

            if (
              candidate.protocol === base.protocol &&
              candidate.resource === base.resource &&
              candidate.port === base.port &&
              candidate.organization === base.organization &&
              candidate.owner === base.owner &&
              candidate.name === base.name &&
              // If the base has no ref (for example didn't have the "/blob/master"
              // part and therefore targeted an entire repository) then we match any
              // ref below that
              (!base.ref || candidate.ref === base.ref) &&
              // Match both on exact equality and any subpath with a slash between
              (candidate.filepath === base.filepath ||
                candidate.filepath.startsWith(pathPrefix))
            ) {
              return [{ row, parsed: candidate }];
            }
            return [];
          } catch {
            return [];
          }
        }),
      );
    }

    return uniqBy(result, entry => entry.row.id);
  }

  // #endregion
}

/**
 * Recursively builds up the SQL expression corresponding to the given filter
 * predicate.
 *
 * @remarks
 *
 * Design note: The code prefers to let the SQL engine achieve case
 * insensitivity. We could attempt to use `.toUpperCase` etc on the client
 * side, but that would only work for the values being passed in, not the column
 * side of the expression. If we let the database perform UPPER on both, we know
 * that they will always be locale consistent etc as well.
 *
 * This does come at a runtime cost. However, the data set is typically rather
 * small in the grand scheme of things, and we can add the proper indices in the
 * future if needed. At this point I considered it not worth the effort.
 */
function applyLocationFilterToQuery(
  clientType: string,
  inputQuery: Knex.QueryBuilder,
  query: FilterPredicate,
): Knex.QueryBuilder {
  let result = inputQuery;

  if (!query || typeof query !== 'object' || Array.isArray(query)) {
    throw new InputError('Invalid filter predicate, expected an object');
  }

  if ('$all' in query) {
    // Explicitly handle the empty case to avoid malformed SQL
    if (query.$all.length === 0) {
      return result.whereRaw('1 = 0');
    }

    return result.where(outer => {
      for (const subQuery of query.$all) {
        outer.andWhere(inner => {
          applyLocationFilterToQuery(clientType, inner, subQuery);
        });
      }
    });
  }

  if ('$any' in query) {
    // Explicitly handle the empty case to avoid malformed SQL
    if (query.$any.length === 0) {
      return result.whereRaw('1 = 0');
    }

    return result.where(outer => {
      for (const subQuery of query.$any) {
        outer.orWhere(inner => {
          applyLocationFilterToQuery(clientType, inner, subQuery);
        });
      }
    });
  }

  if ('$not' in query) {
    return result.whereNot(inner => {
      applyLocationFilterToQuery(clientType, inner, query.$not);
    });
  }

  const entries = Object.entries(query);
  const keys = entries.map(e => e[0]);
  if (keys.some(k => k.startsWith('$'))) {
    throw new InputError(
      `Invalid filter predicate, unknown logic operator '${keys.join(', ')}'`,
    );
  }

  for (const [keyAnyCase, value] of entries) {
    const key = keyAnyCase.toLowerCase();
    if (!['id', 'type', 'target', 'entityref'].includes(key)) {
      throw new InputError(
        `Invalid filter predicate, expected key to be 'id', 'type', 'target', or 'entityRef', got '${keyAnyCase}'`,
      );
    }

    // Map the API field name to the underlying column name
    const column = key === 'entityref' ? 'location_entity_ref' : key;
    result = applyFilterValueToQuery(clientType, result, column, value);
  }

  return result;
}

function applyFilterValueToQuery(
  clientType: string,
  result: Knex.QueryBuilder,
  key: string,
  value: FilterPredicateValue,
): Knex.QueryBuilder {
  // Is it a primitive value?
  if (['string', 'number', 'boolean'].includes(typeof value)) {
    if (clientType === 'pg') {
      return result.whereRaw(`UPPER(??::text) = UPPER(?::text)`, [key, value]);
    }

    if (clientType.includes('mysql')) {
      return result.whereRaw(
        `UPPER(CAST(?? AS CHAR)) = UPPER(CAST(? AS CHAR))`,
        [key, value],
      );
    }

    return result.whereRaw(`UPPER(??) = UPPER(?)`, [key, value]);
  }

  // Is it a matcher object?
  if (typeof value === 'object') {
    if (!value || Array.isArray(value)) {
      throw new InputError(
        `Invalid filter predicate, got unknown matcher object '${JSON.stringify(
          value,
        )}'`,
      );
    }

    // Technically existence checks do not make much sense in the context of
    // this table at the time of writing (values are always present), but
    // there's nothing gained by prohibiting it.
    if ('$exists' in value) {
      return value.$exists ? result.whereNotNull(key) : result.whereNull(key);
    }

    if ('$in' in value) {
      // Explicitly handle the empty case to avoid malformed SQL
      if (value.$in.length === 0) {
        return result.whereRaw('1 = 0');
      }

      // The id is matched with plain equality; it's of UUID type and case
      // insensitivity does not apply.
      if (key === 'id') {
        return result.whereIn(key, value.$in);
      }

      if (clientType === 'pg') {
        const rhs = value.$in.map(() => 'UPPER(?::text)').join(', ');
        return result.whereRaw(`UPPER(??::text) IN (${rhs})`, [
          key,
          ...value.$in,
        ]);
      }

      if (clientType.includes('mysql')) {
        const rhs = value.$in.map(() => 'UPPER(CAST(? AS CHAR))').join(', ');
        return result.whereRaw(`UPPER(CAST(?? AS CHAR)) IN (${rhs})`, [
          key,
          ...value.$in,
        ]);
      }

      const rhs = value.$in.map(() => 'UPPER(?)').join(', ');
      return result.whereRaw(`UPPER(??) IN (${rhs})`, [key, ...value.$in]);
    }

    if ('$hasPrefix' in value) {
      const escaped = value.$hasPrefix.replace(/([\\%_])/g, '\\$1');

      if (clientType === 'pg') {
        return result.whereRaw("?? ilike ? escape '\\'", [key, `${escaped}%`]);
      }

      if (clientType.includes('mysql')) {
        return result.whereRaw("UPPER(??) like UPPER(?) escape '\\\\'", [
          key,
          `${escaped}%`,
        ]);
      }

      return result.whereRaw("UPPER(??) like UPPER(?) escape '\\'", [
        key,
        `${escaped}%`,
      ]);
    }

    // There are no array shaped values for location queries, so we just always
    // fail here
    if ('$contains' in value) {
      return result.whereRaw('1 = 0');
    }

    throw new InputError(
      `Invalid filter predicate, got unknown matcher object '${JSON.stringify(
        value,
      )}'`,
    );
  }

  throw new InputError(
    `Invalid filter predicate, expected value to be a primitive value or a matcher object, got '${typeof value}'`,
  );
}
