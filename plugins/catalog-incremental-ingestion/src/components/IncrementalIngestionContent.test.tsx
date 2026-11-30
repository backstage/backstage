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
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApis, renderInTestApp } from '@backstage/frontend-test-utils';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { catalogIngestionReadPermission } from '@backstage/plugin-catalog-common/alpha';
import { RequirePermission } from '@backstage/plugin-permission-react';
import { DateTime } from 'luxon';
import { catalogIncrementalIngestionApiRef } from '../api';
import {
  CatalogIncrementalIngestionApi,
  IncrementalIngestionMark,
  IncrementalIngestionMarks,
} from '../types';
import { IncrementalIngestionContent } from './IncrementalIngestionContent';

const mark = (
  sequence: number,
  createdAt: string,
): IncrementalIngestionMark => ({
  id: `mark-${sequence}`,
  sequence,
  ingestion_id: 'ingestion-1',
  cursor: { page: 'secret-cursor' },
  created_at: createdAt,
});

function createApi(
  overrides: Partial<jest.Mocked<CatalogIncrementalIngestionApi>> = {},
): jest.Mocked<CatalogIncrementalIngestionApi> {
  return {
    getHealth: jest.fn<
      ReturnType<CatalogIncrementalIngestionApi['getHealth']>,
      []
    >(async () => ({ healthy: true })),
    listProviders: jest.fn<
      ReturnType<CatalogIncrementalIngestionApi['listProviders']>,
      []
    >(async () => ['local-pages']),
    getProvider: jest.fn<
      ReturnType<CatalogIncrementalIngestionApi['getProvider']>,
      [string]
    >(async () => ({
      success: true,
      status: {
        current_action: 'resting',
        next_action_at: '2026-11-29T15:00:00.000Z',
      },
      last_error: null,
    })),
    getMarks: jest.fn<
      ReturnType<CatalogIncrementalIngestionApi['getMarks']>,
      [string]
    >(async () => ({
      kind: 'records',
      records: [
        {
          id: 'mark-1',
          sequence: 7,
          ingestion_id: 'ingestion-1',
          cursor: { page: 'secret-cursor' },
          created_at: '2026-11-29T15:00:00.000Z',
        },
      ],
    })),
    ...overrides,
  };
}

function renderContent(api: CatalogIncrementalIngestionApi) {
  return renderInTestApp(<IncrementalIngestionContent />, {
    apis: [[catalogIncrementalIngestionApiRef, api]],
  });
}

describe('IncrementalIngestionContent', () => {
  it('shows a provider and its marks after the row is clicked', async () => {
    const api = createApi();

    renderContent(api);

    expect(await screen.findByText('local-pages')).toBeInTheDocument();
    expect(screen.getByText('resting')).toBeInTheDocument();
    expect(api.getMarks).not.toHaveBeenCalled();

    await userEvent.click(screen.getByText('local-pages'));

    expect(await screen.findByText('7')).toBeInTheDocument();
    expect(screen.queryByText('secret-cursor')).not.toBeInTheDocument();
    expect(api.getMarks).toHaveBeenCalledWith('local-pages');
  });

  it('formats a SQLite mark timestamp instead of Invalid DateTime', async () => {
    const createdAt = '2026-11-29 16:00:00';
    const api = createApi({
      getMarks: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getMarks']>,
        [string]
      >(async () => ({
        kind: 'records',
        records: [mark(7, createdAt)],
      })),
    });

    renderContent(api);

    await userEvent.click(await screen.findByText('local-pages'));

    const expected = DateTime.fromSQL(createdAt, { zone: 'utc' })
      .setZone(DateTime.local().zoneName)
      .toFormat('yyyy-MM-dd hh:mm:ss ZZZZ');
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(screen.queryByText('Invalid DateTime')).not.toBeInTheDocument();
  });

  it('hides the previous marks while the next provider loads', async () => {
    let releaseSecond: (value: IncrementalIngestionMarks) => void = () => {};
    const secondMarks = new Promise<IncrementalIngestionMarks>(resolve => {
      releaseSecond = resolve;
    });
    const api = createApi({
      listProviders: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['listProviders']>,
        []
      >(async () => ['local-pages', 'local-resting']),
      getMarks: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getMarks']>,
        [string]
      >(name => {
        if (name === 'local-resting') {
          return secondMarks;
        }
        return Promise.resolve({
          kind: 'records',
          records: [mark(7, '2026-11-29T15:00:00.000Z')],
        });
      }),
    });

    renderContent(api);

    await userEvent.click(await screen.findByText('local-pages'));
    expect(await screen.findByText('7')).toBeInTheDocument();

    await userEvent.click(screen.getByText('local-resting'));

    expect(await screen.findByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByText('7')).not.toBeInTheDocument();
    expect(screen.getAllByText('local-pages')).toHaveLength(1);

    releaseSecond({
      kind: 'records',
      records: [mark(3, '2026-11-29T16:00:00.000Z')],
    });

    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(screen.queryByText('7')).not.toBeInTheDocument();
    expect(screen.getAllByText('local-resting').length).toBeGreaterThan(1);
  });

  it('shows an empty alert when there are no providers', async () => {
    const api = createApi({
      listProviders: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['listProviders']>,
        []
      >(async () => []),
    });

    renderContent(api);

    expect(
      await screen.findByText('No incremental providers'),
    ).toBeInTheDocument();
    expect(api.getProvider).not.toHaveBeenCalled();
  });

  it('shows the duplicate provider names above the table', async () => {
    const api = createApi({
      getHealth: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getHealth']>,
        []
      >(async () => ({
        healthy: false,
        duplicateIngestions: ['local-duplicate'],
      })),
    });

    renderContent(api);

    expect(
      await screen.findByText('Duplicate ingestions: local-duplicate'),
    ).toBeInTheDocument();
    expect(screen.getByText('local-pages')).toBeInTheDocument();
  });

  it('shows the restarting message instead of a marks table', async () => {
    const api = createApi({
      getMarks: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getMarks']>,
        [string]
      >(async () => ({
        kind: 'message',
        message: 'No records yet (provider is restarting)',
      })),
    });

    renderContent(api);

    await userEvent.click(await screen.findByText('local-pages'));

    expect(
      await screen.findByText('No records yet (provider is restarting)'),
    ).toBeInTheDocument();
    expect(screen.queryByText('7')).not.toBeInTheDocument();
  });

  it('shows an error panel when the provider list fails', async () => {
    const api = createApi({
      listProviders: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['listProviders']>,
        []
      >(async () => {
        throw new Error('catalog unavailable');
      }),
    });

    renderContent(api);

    expect(await screen.findByText('catalog unavailable')).toBeInTheDocument();
    expect(screen.queryByText('local-pages')).not.toBeInTheDocument();
  });

  it('hides the content when the read permission is denied', async () => {
    const api = createApi();

    renderInTestApp(
      <RequirePermission
        permission={catalogIngestionReadPermission}
        errorPage={<h1>Not found</h1>}
      >
        <IncrementalIngestionContent />
      </RequirePermission>,
      {
        apis: [
          [catalogIncrementalIngestionApiRef, api],
          mockApis.permission({ authorize: AuthorizeResult.DENY }),
        ],
      },
    );

    expect(
      await screen.findByRole('heading', { name: 'Not found' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('local-pages')).not.toBeInTheDocument();
    expect(api.getHealth).not.toHaveBeenCalled();
  });
});
