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

  const tables = Object.fromEntries(
    await Promise.all(
      tableNames.map(async ({ name }) => {
        const columns = await knex.table(name).columnInfo();
        const { rows: indices } = await knex.raw<{
          rows: SchemaIndexInfo[];
        }>(
          `
          SELECT
            index_class.relname as name,
            index.indisunique as unique,
            index.indisprimary as primary,
            json_agg(attribute.attname ORDER BY keys.rn) as columns
          FROM
            pg_class table_class,
            pg_class index_class,
            pg_index index,
            UNNEST(index.indkey) WITH ORDINALITY keys(id, rn)
          INNER JOIN pg_attribute attribute
            ON attribute.attnum = keys.id
          WHERE
            table_class.oid = index.indrelid
            AND table_class.relkind = 'r'
            AND table_class.relname = ?
            AND index_class.oid = index.indexrelid
            AND attribute.attrelid = table_class.oid
          GROUP BY index_class.relname, index.indexrelid
        `,
          [name],
        );
        // Triggers that foreign keys and other constraints create internally
        // are left out, since the columns and indices already describe them
        const { rows: triggers } = await knex.raw<{
          rows: SchemaTriggerInfo[];
        }>(
          `
          SELECT
            trigger.tgname as name,
            pg_get_triggerdef(trigger.oid) as definition
          FROM pg_trigger trigger
          INNER JOIN pg_class table_class
            ON table_class.oid = trigger.tgrelid
          INNER JOIN pg_namespace namespace
            ON namespace.oid = table_class.relnamespace
          WHERE
            NOT trigger.tgisinternal
            AND namespace.nspname = 'public'
            AND table_class.relname = ?
        `,
          [name],
        );
        return [
          name,
          {
            name,
            columns,
            indices: Object.fromEntries(
              indices.map(index => [index.name, index]),
            ),
            triggers: Object.fromEntries(
              triggers.map(trigger => [trigger.name, trigger]),
            ),
          },
        ];
      }),
    ),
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
