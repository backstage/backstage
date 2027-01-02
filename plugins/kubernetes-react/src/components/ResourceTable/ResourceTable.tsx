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

import { ReactNode, useMemo } from 'react';
import {
  Cell,
  Table,
  Text,
  useTable,
  type ColumnConfig,
  type TableItem,
} from '@backstage/ui';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../translation';
import styles from './ResourceTable.module.css';

/** @internal */
export interface ResourceTableColumn<T> {
  id: string;
  label: string;
  render: (item: T) => ReactNode;
  /** Share of the table width, 1 by default */
  size?: number;
  /** Whether the column names the row. Exactly one column has to. */
  isRowHeader?: boolean;
}

/** @internal */
export interface ResourceTableProps<T extends TableItem> {
  columns: ResourceTableColumn<T>[];
  /** The ids keep drawers in the rows open when the data is refreshed */
  data: T[];
}

/**
 * A paginated table of resources.
 *
 * @internal
 */
export const ResourceTable = <T extends TableItem>({
  columns,
  data,
}: ResourceTableProps<T>) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const columnConfig = useMemo<ColumnConfig<T>[]>(
    () =>
      columns.map(({ id, label, render, size = 1, isRowHeader }) => ({
        id,
        label,
        isRowHeader,
        defaultWidth: `${size}fr`,
        minWidth: 100,
        cell: item => <Cell className={styles.cell}>{render(item)}</Cell>,
      })),
    [columns],
  );
  // The table can't render two rows with the same id, and the same object can
  // be listed twice
  const uniqueData = useMemo(() => {
    const seen = new Map<string | number, number>();
    return data.map(item => {
      const count = seen.get(item.id) ?? 0;
      seen.set(item.id, count + 1);
      return count ? { ...item, id: `${item.id}-${count}` } : item;
    });
  }, [data]);
  const { tableProps } = useTable({
    mode: 'complete',
    data: uniqueData,
    paginationOptions: {
      pageSize: 5,
      pageSizeOptions: [5, 10, 20].map(value => ({
        value,
        label: t('resourceTable.pageSize', { pageSize: String(value) }),
      })),
      getLabel: ({ pageSize, offset = 0, totalCount = 0 }) =>
        t('resourceTable.range', {
          from: String(Math.min(offset + 1, totalCount)),
          to: String(Math.min(offset + pageSize, totalCount)),
          total: String(totalCount),
        }),
    },
  });

  return (
    <Table
      className={styles.table}
      columnConfig={columnConfig}
      {...tableProps}
      emptyState={<Text>{t('resourceTable.empty')}</Text>}
    />
  );
};
