/*
 * Copyright 2024 The Backstage Authors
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

import type { Knex } from 'knex';
import {
  SchemaColumnInfo,
  SchemaFunctionInfo,
  SchemaIndexInfo,
  SchemaInfo,
  SchemaSequenceInfo,
  SchemaTriggerInfo,
} from './types';

/**
 * Reads the `public` schema of a PostgreSQL database, as it is shown in SQL
 * reports and compared before and after each down migration.
 *
 * It covers tables with their columns, indices and triggers, as well as
 * sequences and functions. Triggers that PostgreSQL creates internally for
 * constraints such as foreign keys are left out, and so are functions that
 * belong to an extension, since migrations don't create either of them
 * directly. Trigger and function definitions are included in full, so that
 * changes to the logic they hold show up in the reports.
 */
export async function getPgSchemaInfo(knex: Knex): Promise<SchemaInfo> {
  const { rows: tableNames } = await knex.raw<{ rows: { name: string }[] }>(`
    SELECT table_name as name
    FROM information_schema.tables
    WHERE
      table_schema = 'public'
      AND table_type = 'BASE TABLE'
      AND table_name NOT LIKE 'knex_migrations%'
  `);

  // Read each kind of metadata once per migration, regardless of table count.
  const { rows: columns } = await knex.raw<{
    rows: (SchemaColumnInfo & { tableName: string })[];
  }>(`
    SELECT
      table_name AS "tableName",
      column_name AS name,
      data_type AS type,
      character_maximum_length AS "maxLength",
      is_nullable = 'YES' AS nullable,
      column_default AS "defaultValue"
    FROM information_schema.columns
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position
  `);

  const { rows: indices } = await knex.raw<{
    rows: (SchemaIndexInfo & { tableName: string })[];
  }>(`
    SELECT
      table_class.relname AS "tableName",
      index_class.relname as name,
      idx.indisunique as unique,
      idx.indisprimary as primary,
      json_agg(attribute.attname ORDER BY keys.rn) as columns
    FROM pg_index idx
    JOIN pg_class table_class ON table_class.oid = idx.indrelid
    JOIN pg_class index_class ON index_class.oid = idx.indexrelid
    CROSS JOIN UNNEST(idx.indkey) WITH ORDINALITY keys(id, rn)
    JOIN pg_attribute attribute
      ON attribute.attnum = keys.id AND attribute.attrelid = table_class.oid
    WHERE table_class.relkind = 'r'
      AND table_class.relnamespace = 'public'::regnamespace
    GROUP BY table_class.relname, index_class.relname, idx.indexrelid
  `);

  // Exclude triggers that PostgreSQL creates for constraints.
  const { rows: triggers } = await knex.raw<{
    rows: (SchemaTriggerInfo & { tableName: string })[];
  }>(`
    SELECT
      table_class.relname AS "tableName",
      trigger.tgname as name,
      pg_get_triggerdef(trigger.oid) as definition
    FROM pg_trigger trigger
    INNER JOIN pg_class table_class ON table_class.oid = trigger.tgrelid
    WHERE NOT trigger.tgisinternal
      AND table_class.relnamespace = 'public'::regnamespace
  `);

  function byName<T extends { tableName: string; name: string }>(
    rows: T[],
    table: string,
  ) {
    return Object.fromEntries(
      rows
        .filter(row => row.tableName === table)
        .map(({ tableName, ...item }) => [item.name, item] as const),
    );
  }

  const tables = Object.fromEntries(
    tableNames.map(({ name }) => [
      name,
      {
        name,
        columns: byName(columns, name),
        indices: byName(indices, name),
        triggers: byName(triggers, name),
      },
    ]),
  );

  const { rows: sequences } = await knex.raw<{
    rows: SchemaSequenceInfo[];
  }>(`
    SELECT sequence_name as name, data_type as type
    FROM information_schema.sequences
    WHERE
      sequence_schema = 'public'
      AND sequence_name NOT LIKE 'knex_migrations%'
  `);

  // Functions that belong to an extension are left out, since they are not
  // created by the migrations
  const { rows: functions } = await knex.raw<{
    rows: SchemaFunctionInfo[];
  }>(`
    SELECT
      proc.oid::regprocedure::text as name,
      pg_get_functiondef(proc.oid) as definition
    FROM pg_proc proc
    INNER JOIN pg_namespace namespace
      ON namespace.oid = proc.pronamespace
    WHERE
      namespace.nspname = 'public'
      AND proc.prokind IN ('f', 'p')
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend depend
        WHERE
          depend.classid = 'pg_proc'::regclass
          AND depend.objid = proc.oid
          AND depend.deptype = 'e'
      )
  `);

  return {
    tables,
    sequences: Object.fromEntries(sequences.map(seq => [seq.name, seq])),
    functions: Object.fromEntries(functions.map(fn => [fn.name, fn])),
  };
}
