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

import { Knex } from 'knex';
import { DbSearchRow } from '../../tables';
import { buildEntityDocument } from './buildEntityDocument';

/**
 * Whether the `search_documents` table exists for this database: it is only
 * created on PostgreSQL.
 */
export function hasSearchDocuments(knex: Knex): boolean {
  return knex.client.config.client === 'pg';
}

function rowValues(entityId: string, hash: string, searchRows: DbSearchRow[]) {
  const row = buildEntityDocument(entityId, hash, searchRows);
  return [
    row.entity_id,
    JSON.stringify(row.doc),
    row.doc_version,
    row.hash,
    row.kind,
    row.spec_type,
    row.namespace,
    row.name,
  ];
}

const COLUMNS =
  '(entity_id, doc, doc_version, hash, kind, spec_type, namespace, name)';
const VALUES = '(?, ?::jsonb, ?::integer, ?, ?, ?, ?, ?)';
const UPDATE = `
  doc = excluded.doc, doc_version = excluded.doc_version, hash = excluded.hash,
  kind = excluded.kind, spec_type = excluded.spec_type,
  namespace = excluded.namespace, name = excluded.name`;

/**
 * Writes the search document of an entity as part of publishing it, in the
 * same transaction as its `final_entities` row and search rows. The stitcher
 * always has the newest state, so this overwrites whatever is there.
 */
export async function writeSearchDocument(
  tx: Knex.Transaction,
  entityId: string,
  hash: string,
  searchRows: DbSearchRow[],
): Promise<void> {
  if (!hasSearchDocuments(tx)) {
    return;
  }
  await tx.raw(
    `insert into search_documents ${COLUMNS} values ${VALUES}
     on conflict (entity_id) do update set ${UPDATE}
     -- Never replace a document of a newer format, such as one written by a
     -- newer version of the catalog during a rolling deployment
     where search_documents.doc_version <= excluded.doc_version
       and (search_documents.doc, search_documents.doc_version,
            search_documents.hash, search_documents.kind,
            search_documents.spec_type, search_documents.namespace,
            search_documents.name)
       is distinct from (excluded.doc, excluded.doc_version, excluded.hash,
            excluded.kind, excluded.spec_type, excluded.namespace,
            excluded.name)`,
    rowValues(entityId, hash, searchRows),
  );
}

/**
 * Writes search documents in the background, for entities whose document is
 * missing, of an older format version, or built from another hash than the
 * entity's current one.
 *
 * Each row is only written if the entity still has the hash that its search
 * rows were read with, so it never replaces a newer document with an older
 * one that was read before a publication. A row of a newer format version,
 * written by a newer version of the catalog, is never replaced. In the
 * remaining race, where a publication commits while this waits for its row
 * lock, the row ends up with an outdated hash and the next run rewrites it.
 */
export async function backfillSearchDocuments(
  knex: Knex,
  rows: Array<{ entityId: string; hash: string; searchRows: DbSearchRow[] }>,
): Promise<number> {
  if (!hasSearchDocuments(knex) || rows.length === 0) {
    return 0;
  }
  return knex.transaction(async tx => {
    // Lock the `final_entities` rows before checking their hashes, in the same
    // order as the stitcher, which writes `final_entities` before the document
    // in one transaction. While the locks are held no stitch can publish
    // these entities, so a document is only written while its hash is the
    // published one, and never replaces a document of a newer publication.
    const locked: Array<{ entity_id: string; hash: string }> = await tx(
      'final_entities',
    )
      .whereIn(
        'entity_id',
        rows.map(r => r.entityId),
      )
      .whereNotNull('final_entity')
      .orderBy('entity_id')
      .forShare()
      .select('entity_id', 'hash');
    const current = new Map(locked.map(r => [r.entity_id, r.hash]));
    const writable = rows.filter(r => current.get(r.entityId) === r.hash);
    if (writable.length === 0) {
      return 0;
    }
    const result = await tx.raw(
      `insert into search_documents ${COLUMNS}
       values ${writable.map(() => VALUES).join(', ')}
       on conflict (entity_id) do update set ${UPDATE}
       where search_documents.doc_version <= excluded.doc_version
         and (search_documents.doc_version < excluded.doc_version
              or search_documents.hash <> excluded.hash)`,
      writable.flatMap(r => rowValues(r.entityId, r.hash, r.searchRows)),
    );
    // Rows inserted or updated, without those the conflict clause skipped
    return result.rowCount ?? 0;
  });
}
