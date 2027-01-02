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
import { ResponseError } from '@backstage/errors';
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

async function responseError(status: number, statusText: string) {
  return ResponseError.fromResponse({
    status,
    statusText,
    headers: new Headers({ 'content-type': 'application/json' }),
    text: async () =>
      JSON.stringify({
        error: { name: 'Error', message: statusText },
        response: { statusCode: status },
      }),
  } as Response);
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

  it('pages ingestion marks and returns to the first page on reload', async () => {
    const records = Array.from({ length: 21 }, (_, index) =>
      mark(index + 1, '2026-11-29T15:00:00.000Z'),
    );
    const api = createApi({
      getMarks: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getMarks']>,
        [string]
      >(async () => ({
        kind: 'records',
        records,
      })),
    });

    renderContent(api);

    await userEvent.click(await screen.findByText('local-pages'));

    expect(await screen.findByText('1 - 20 of 21')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: '1' })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: '21' })).not.toBeInTheDocument();

    const nextPage = screen
      .getAllByRole('button', { name: 'Next table page' })
      .find(button => !button.hasAttribute('disabled'));
    await userEvent.click(nextPage!);

    expect(await screen.findByText('21 - 21 of 21')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: '21' })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: '1' })).not.toBeInTheDocument();

    await userEvent.click(screen.getAllByText('local-pages')[0]);

    expect(await screen.findByText('1 - 20 of 21')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: '1' })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: '21' })).not.toBeInTheDocument();
  });

  it('loads marks when the provider row is activated from the keyboard', async () => {
    const api = createApi();

    renderContent(api);

    const row = await screen.findByRole('row', { name: /local-pages/ });
    row.focus();
    await userEvent.keyboard('{Enter}');

    expect(await screen.findByText('7')).toBeInTheDocument();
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
      .toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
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

    expect(await screen.findByText('Loading table data.')).toBeInTheDocument();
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

  it('reloads marks when the selected row is clicked again', async () => {
    let calls = 0;
    const api = createApi({
      getMarks: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getMarks']>,
        [string]
      >(async () => {
        calls += 1;
        return {
          kind: 'records',
          records: [mark(calls, '2026-11-29T15:00:00.000Z')],
        };
      }),
    });

    renderContent(api);

    await userEvent.click(await screen.findByText('local-pages'));
    expect(await screen.findByText('1')).toBeInTheDocument();

    await userEvent.click(screen.getAllByText('local-pages')[0]);

    expect(await screen.findByText('2')).toBeInTheDocument();
    expect(api.getMarks).toHaveBeenCalledTimes(2);
  });

  it('searches the provider text shown in the table', async () => {
    const nextActionAt = '2026-12-08T13:22:22.000Z';
    const formatted = DateTime.fromISO(nextActionAt, { setZone: true })
      .setZone(DateTime.local().zoneName)
      .toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
    const missing = await responseError(404, 'Not Found');
    const api = createApi({
      listProviders: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['listProviders']>,
        []
      >(async () => ['local-pages', 'local-gone']),
      getProvider: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getProvider']>,
        [string]
      >(async name => {
        if (name === 'local-gone') {
          throw missing;
        }
        return {
          success: true,
          status: {
            current_action: 'resting',
            next_action_at: nextActionAt,
          },
          last_error: null,
        };
      }),
    });

    renderContent(api);

    expect(await screen.findByText('local-pages')).toBeInTheDocument();
    expect(screen.getByText('Provider not found')).toBeInTheDocument();

    const search = screen.getByRole('searchbox', { name: 'Search providers' });
    await userEvent.type(search, formatted);

    expect(screen.getByText('local-pages')).toBeInTheDocument();
    expect(screen.queryByText('local-gone')).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'not found');

    expect(screen.getByText('local-gone')).toBeInTheDocument();
    expect(screen.getByText('Provider not found')).toBeInTheDocument();
    expect(screen.queryByText('local-pages')).not.toBeInTheDocument();
  });

  it('leaves the next action empty while a provider is bursting', async () => {
    const nextActionAt = '2026-11-29T15:30:00.000Z';
    const formatted = DateTime.fromISO(nextActionAt, { setZone: true })
      .setZone(DateTime.local().zoneName)
      .toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
    const api = createApi({
      getProvider: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getProvider']>,
        [string]
      >(async () => ({
        success: true,
        status: {
          current_action: 'bursting',
          next_action_at: nextActionAt,
        },
        last_error: null,
      })),
    });

    renderContent(api);

    expect(await screen.findByText('bursting')).toBeInTheDocument();
    expect(screen.queryByText(formatted)).not.toBeInTheDocument();
  });

  it('keeps the other providers when one status request is not found', async () => {
    const missing = await responseError(404, 'Not Found');
    const api = createApi({
      getHealth: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getHealth']>,
        []
      >(async () => ({
        healthy: false,
        duplicateIngestions: ['local-duplicate'],
      })),
      listProviders: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['listProviders']>,
        []
      >(async () => ['local-pages', 'local-gone']),
      getProvider: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getProvider']>,
        [string]
      >(async name => {
        if (name === 'local-gone') {
          throw missing;
        }
        return {
          success: true,
          status: {
            current_action: 'resting',
            next_action_at: '2026-11-29T15:00:00.000Z',
          },
          last_error: null,
        };
      }),
    });

    renderContent(api);

    expect(await screen.findByText('local-pages')).toBeInTheDocument();
    expect(screen.getByText('resting')).toBeInTheDocument();
    expect(screen.getByText('local-gone')).toBeInTheDocument();
    expect(screen.getByText('Provider not found')).toBeInTheDocument();
    expect(
      screen.getByText('Duplicate ingestions: local-duplicate'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Not Found')).not.toBeInTheDocument();
  });

  it('shows an error panel when a provider status request fails', async () => {
    const api = createApi({
      getProvider: jest.fn<
        ReturnType<CatalogIncrementalIngestionApi['getProvider']>,
        [string]
      >(async () => {
        throw await responseError(500, 'Internal Server Error');
      }),
    });

    renderContent(api);

    expect(
      await screen.findByText('Request failed with 500 Internal Server Error'),
    ).toBeInTheDocument();
    expect(screen.queryByText('local-pages')).not.toBeInTheDocument();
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
