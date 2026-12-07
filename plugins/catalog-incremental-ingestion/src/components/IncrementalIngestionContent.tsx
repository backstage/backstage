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
import { useApi } from '@backstage/frontend-plugin-api';
import useAsync from 'react-use/esm/useAsync';
import { catalogIncrementalIngestionApiRef } from '../api';
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  CellText,
  ColumnConfig,
  Flex,
  SearchField,
  SortDescriptor,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import { ResponseError } from '@backstage/errors';
import { IncrementalIngestionMark } from '../types';
import { useState, useCallback } from 'react';
import { DateTime } from 'luxon';

const alertStyle = {
  placeSelf: 'center',
  margin: 'var(--bui-space-4)',
} as const;

const pageSize = { pageSize: 20, showPageSizeOptions: false } as const;

type ProviderRow = {
  id: string;
  name: string;
  current_action: string;
  next_action_at?: string;
  last_error?: string | null;
  unavailable?: boolean;
};

/**
 * Formats an ingestion timestamp in the user's local time.
 *
 * ISO strings keep their offset. SQLite stores `created_at` as
 * `YYYY-MM-DD HH:MM:SS` in UTC, which `fromISO` does not accept.
 */
export const convertTimeToLocalTimezone = (
  dateTime: string | Date | number,
) => {
  const raw =
    typeof dateTime === 'string' ? dateTime : new Date(dateTime).toISOString();

  const iso = DateTime.fromISO(raw, { setZone: true });
  const parsed = iso.isValid ? iso : DateTime.fromSQL(raw, { zone: 'utc' });

  if (!parsed.isValid) {
    return 'unknown';
  }

  return parsed
    .setZone(DateTime.local().zoneName)
    .toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
};

function sortByColumn<T extends object>(items: T[], sort: SortDescriptor): T[] {
  const key = String(sort.column) as keyof T;
  const direction = sort.direction === 'descending' ? -1 : 1;
  return [...items].sort((left, right) => {
    const a = left[key];
    const b = right[key];
    if ((a === null || a === undefined) && (b === null || b === undefined)) {
      return 0;
    }
    if (a === null || a === undefined) {
      return 1;
    }
    if (b === null || b === undefined) {
      return -1;
    }
    if (typeof a === 'number' && typeof b === 'number') {
      return (a - b) * direction;
    }
    return String(a).localeCompare(String(b)) * direction;
  });
}

function matchesQuery(
  values: Array<string | number | null | undefined>,
  query: string,
) {
  const needle = query.toLowerCase();
  return values.some(value =>
    String(value ?? '')
      .toLowerCase()
      .includes(needle),
  );
}

const providerColumns: ColumnConfig<ProviderRow>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    isSortable: true,
    cell: row => <CellText title={row.name} />,
  },
  {
    id: 'current_action',
    label: 'Current Action',
    isSortable: true,
    cell: row => (
      <CellText
        title={row.unavailable ? 'Provider not found' : row.current_action}
      />
    ),
  },
  {
    id: 'next_action_at',
    label: 'Next Action',
    isSortable: true,
    cell: row => (
      <CellText
        title={
          row.next_action_at
            ? convertTimeToLocalTimezone(row.next_action_at)
            : ''
        }
      />
    ),
  },
  {
    id: 'last_error',
    label: 'Last Error',
    isSortable: true,
    cell: row => <CellText title={row.last_error ?? ''} />,
  },
];

const markColumns: ColumnConfig<IncrementalIngestionMark>[] = [
  {
    id: 'sequence',
    label: 'Sequence',
    isRowHeader: true,
    isSortable: true,
    cell: row => <CellText title={String(row.sequence)} />,
  },
  {
    id: 'created_at',
    label: 'Created At',
    isSortable: true,
    cell: row => (
      <CellText
        title={convertTimeToLocalTimezone(row.created_at) || 'unknown'}
      />
    ),
  },
];

export const IncrementalIngestionContent = () => {
  const incrementalIngestionApi = useApi(catalogIncrementalIngestionApiRef);

  const {
    loading,
    error,
    value: data,
  } = useAsync(async () => {
    const [health, names] = await Promise.all([
      incrementalIngestionApi.getHealth(),
      incrementalIngestionApi.listProviders(),
    ]);
    const providers = await Promise.all(
      names.map(async (name): Promise<ProviderRow> => {
        try {
          const provider = await incrementalIngestionApi.getProvider(name);
          return {
            id: name,
            name,
            current_action: provider.status.current_action,
            next_action_at:
              provider.status.current_action === 'bursting'
                ? undefined
                : provider.status.next_action_at,
            last_error: provider.last_error,
          };
        } catch (providerError) {
          if (
            ResponseError.is(providerError) &&
            providerError.statusCode === 404
          ) {
            return {
              id: name,
              name,
              current_action: '',
              unavailable: true,
            };
          }
          throw providerError;
        }
      }),
    );
    return { health, providers };
  }, []);

  const [selectedProvider, setSelectedProvider] = useState<string>();
  const [marksRefresh, setMarksRefresh] = useState(0);
  const selectProvider = useCallback((name: string) => {
    setSelectedProvider(name);
    setMarksRefresh(refresh => refresh + 1);
  }, []);

  const {
    value: marks,
    loading: marksLoading,
    error: marksError,
  } = useAsync(async () => {
    if (!selectedProvider) {
      return undefined;
    }
    return incrementalIngestionApi.getMarks(selectedProvider);
  }, [selectedProvider, marksRefresh]);

  const providers = data?.providers ?? [];
  const { tableProps: providerTableProps, search: providerSearch } = useTable({
    mode: 'complete',
    data: loading ? undefined : providers,
    paginationOptions: pageSize,
    searchFn: (items, query) =>
      items.filter(item =>
        matchesQuery(
          [
            item.name,
            item.current_action,
            item.next_action_at,
            item.last_error,
          ],
          query,
        ),
      ),
    sortFn: sortByColumn,
  });

  const markRecords = marks?.kind === 'records' ? marks.records : [];
  const { tableProps: marksTableProps, search: marksSearch } = useTable({
    mode: 'complete',
    data: !selectedProvider || marksLoading ? undefined : markRecords,
    paginationOptions: pageSize,
    searchFn: (items, query) =>
      items.filter(item =>
        matchesQuery([item.sequence, item.created_at], query),
      ),
    sortFn: sortByColumn,
  });

  if (loading) {
    return <Table columnConfig={providerColumns} {...providerTableProps} />;
  }

  if (error) {
    return <Alert status="danger" icon title={error.message} />;
  }

  return (
    <Flex direction="column" gap="4">
      {data?.health.healthy === false && (
        <Alert
          status="warning"
          icon
          title={`Duplicate ingestions: ${data.health.duplicateIngestions.join(
            ', ',
          )}`}
        />
      )}
      <SearchField
        aria-label="Search providers"
        placeholder="Search"
        {...providerSearch}
      />
      <Table
        {...providerTableProps}
        columnConfig={providerColumns}
        rowConfig={{ onClick: row => selectProvider(row.name) }}
        emptyState={
          <Alert
            status="info"
            title={
              providerSearch.value
                ? 'No matching providers'
                : 'No incremental providers'
            }
            style={alertStyle}
          />
        }
      />
      {selectedProvider && (
        <Card>
          <CardHeader>
            <Text as="h2" variant="title-small">
              {selectedProvider}
            </Text>
          </CardHeader>
          <CardBody>
            {marksLoading && (
              <Table
                columnConfig={markColumns}
                data={undefined}
                pagination={{ type: 'none' }}
                isPending
              />
            )}
            {!marksLoading && marksError && (
              <Alert status="danger" icon title={marksError.message} />
            )}
            {!marksLoading && marks?.kind === 'message' && (
              <Alert status="info" title={marks.message} style={alertStyle} />
            )}
            {!marksLoading && marks?.kind === 'records' && (
              <Flex direction="column" gap="4">
                <SearchField
                  aria-label="Search marks"
                  placeholder="Search"
                  {...marksSearch}
                />
                <Table
                  {...marksTableProps}
                  columnConfig={markColumns}
                  emptyState={
                    <Alert
                      status="info"
                      title={
                        marksSearch.value
                          ? 'No matching marks'
                          : 'No ingestion marks'
                      }
                      style={alertStyle}
                    />
                  }
                />
              </Flex>
            )}
          </CardBody>
        </Card>
      )}
    </Flex>
  );
};
