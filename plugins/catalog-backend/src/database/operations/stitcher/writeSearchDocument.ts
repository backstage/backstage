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
 * Whether the search_documents table exists for this database: it is only
 * created on PostgreSQL.
 */
export function hasSearchDocuments(knex: Knex): boolean {
  return knex.client.config.client === 'pg';
}

function rowValues(entityId: string, searchRows: DbSearchRow[]) {
  const row = buildEntityDocument(entityId, searchRows);
  return [
    row.entity_id,
    JSON.stringify(row.doc),
    row.doc_version,
    row.kind,
    row.spec_type,
    row.namespace,
    row.name,
  ];
}

const COLUMNS =
  '(entity_id, doc, doc_version, kind, spec_type, namespace, name)';
const VALUES = '(?, ?::jsonb, ?::integer, ?, ?, ?, ?)';

/**
 * Writes the search document of an entity as part of publishing it, in the
 * same transaction as its search rows. The stitcher always has the newest
 * state, so this overwrites whatever is there.
 */
export async function writeSearchDocument(
  tx: Knex.Transaction,
  entityId: string,
  searchRows: DbSearchRow[],
): Promise<void> {
  if (!hasSearchDocuments(tx)) {
    return;
  }
  await tx.raw(
    `insert into search_documents ${COLUMNS} values ${VALUES}
     on conflict (entity_id) do update set
       doc = excluded.doc, doc_version = excluded.doc_version,
       kind = excluded.kind, spec_type = excluded.spec_type,
       namespace = excluded.namespace, name = excluded.name
     where (search_documents.doc, search_documents.doc_version,
            search_documents.kind, search_documents.spec_type,
            search_documents.namespace, search_documents.name)
       is distinct from (excluded.doc, excluded.doc_version,
            excluded.kind, excluded.spec_type,
            excluded.namespace, excluded.name)`,
    rowValues(entityId, searchRows),
  );
}

/**
 * Writes search documents in the background, for entities that have none or
 * an older format version. It never overwrites a row of the current version,
 * so a concurrent publication by the stitcher always wins: a missing row is
 * only inserted if it is still missing, and an old one is only updated if it
 * is still old when the update locks it.
 */
export async function backfillSearchDocuments(
  knex: Knex,
  rows: Array<{ entityId: string; searchRows: DbSearchRow[] }>,
): Promise<void> {
  if (!hasSearchDocuments(knex) || rows.length === 0) {
    return;
  }
  const values = rows.map(() => VALUES).join(', ');
  const bindings = rows.flatMap(r => rowValues(r.entityId, r.searchRows));
  // Only for entities that are still published, so that one deleted in the
  // meantime does not fail the whole batch on the foreign key
  await knex.raw(
    `insert into search_documents ${COLUMNS}
     select v.* from (values ${values}) as v ${COLUMNS}
     where exists (select 1 from final_entities fe
                   where fe.entity_id = v.entity_id and fe.final_entity is not null)
     on conflict (entity_id) do update set
       doc = excluded.doc, doc_version = excluded.doc_version,
       kind = excluded.kind, spec_type = excluded.spec_type,
       namespace = excluded.namespace, name = excluded.name
     where search_documents.doc_version < excluded.doc_version`,
    bindings,
  );
}
