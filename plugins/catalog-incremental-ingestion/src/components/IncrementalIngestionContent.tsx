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
  ErrorPanel,
  Progress,
  TableColumn,
  Table,
} from '@backstage/core-components';
import { Alert, Text } from '@backstage/ui';
import { ResponseError } from '@backstage/errors';
import { IncrementalIngestionMark } from '../types';
import { MouseEvent, useState, useCallback } from 'react';
import { DateTime } from 'luxon';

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

export const IncrementalIngestionContent = () => {
  const incrementalIngestionApi = useApi(catalogIncrementalIngestionApiRef);

  type ProviderRow = {
    name: string;
    current_action: string;
    next_action_at?: string;
    last_error?: string | null;
    unavailable?: boolean;
  };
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
      names.map(async name => {
        try {
          const provider = await incrementalIngestionApi.getProvider(name);
          return {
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
            return { name, current_action: '', unavailable: true };
          }
          throw providerError;
        }
      }),
    );
    return { health, providers };
  }, []);

  const [selectedProvider, setSelectedProvider] = useState<string>();
  const [marksRefresh, setMarksRefresh] = useState(0);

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
  const handleRowClick = useCallback(
    (_event?: MouseEvent, rowData?: { name: string }) => {
      setSelectedProvider(rowData?.name);
      setMarksRefresh(refresh => refresh + 1);
    },
    [],
  );

  if (loading) {
    return <Progress />;
  }

  if (error) {
    return <ErrorPanel error={error} />;
  }

  const columns: TableColumn<ProviderRow>[] = [
    {
      title: <Text>Name</Text>,
      sorting: true,
      field: 'name',
    },
    {
      title: <Text>Current Action</Text>,
      sorting: true,
      field: 'current_action',
      render: (row: ProviderRow) =>
        row.unavailable ? 'Provider not found' : row.current_action,
    },
    {
      title: <Text>Next Action</Text>,
      sorting: true,
      field: 'next_action_at',
      render: (row: ProviderRow) =>
        row.next_action_at
          ? convertTimeToLocalTimezone(row.next_action_at)
          : undefined,
    },
    {
      title: <Text>Last Error</Text>,
      field: 'last_error',
      sorting: true,
      render: (row: ProviderRow) => row.last_error ?? undefined,
    },
  ];

  const markColumns: TableColumn[] = [
    {
      title: <Text>Sequence</Text>,
      sorting: true,
      field: 'sequence',
      render: (rowData: IncrementalIngestionMark | {}) =>
        (rowData as IncrementalIngestionMark).sequence,
    },
    {
      title: <Text>Created At</Text>,
      sorting: true,
      field: 'created_at',
      render: (rowData: IncrementalIngestionMark | {}) =>
        convertTimeToLocalTimezone(
          (rowData as IncrementalIngestionMark).created_at,
        ) || 'unknown',
    },
  ];

  return (
    <>
      {data?.health.healthy === false && (
        <Alert
          status="warning"
          icon
          title={`Duplicate ingestions: ${data.health.duplicateIngestions.join(
            ', ',
          )}`}
        />
      )}
      <Table
        options={{ pageSize: 20, search: true, emptyRowsWhenPaging: false }}
        columns={columns}
        data={data?.providers ?? []}
        emptyContent={
          <Alert
            status="info"
            title="No incremental providers"
            style={{ placeSelf: 'center', margin: 'var(--bui-space-4)' }}
          />
        }
        onRowClick={handleRowClick}
      />
      {selectedProvider && marksLoading && <Progress />}
      {selectedProvider && !marksLoading && (
        <>
          {(marksError || marks) && <Text>{selectedProvider}</Text>}
          {marksError && <ErrorPanel error={marksError} />}
          {marks?.kind === 'message' && (
            <Alert
              status="info"
              title={marks.message}
              style={{ placeSelf: 'center', margin: 'var(--bui-space-4)' }}
            />
          )}
          {marks?.kind === 'records' && (
            <Table
              options={{
                pageSize: 20,
                search: true,
                emptyRowsWhenPaging: false,
              }}
              columns={markColumns}
              data={marks.records}
            />
          )}
        </>
      )}
    </>
  );
};
