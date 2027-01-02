/*
 * Copyright 2020 The Backstage Authors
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

import {
  ANNOTATION_EDIT_URL,
  ANNOTATION_VIEW_URL,
  Entity,
} from '@backstage/catalog-model';
import { ApiProvider } from '@backstage/core-app-api';
import {
  EntityKindFilter,
  EntityTypeFilter,
  entityRouteRef,
  MockStarredEntitiesApi,
  starredEntitiesApiRef,
  UserListFilter,
} from '@backstage/plugin-catalog-react';
import { MockEntityListContextProvider } from '@backstage/plugin-catalog-react/testUtils';
import {
  appLanguageApiRef,
  translationApiRef,
} from '@backstage/core-plugin-api/alpha';
import {
  renderInTestApp,
  TestApiProvider,
  TestApiRegistry,
  mockApis as testUtilsMockApis,
} from '@backstage/test-utils';
import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { CatalogTable } from './CatalogTable';
import { CatalogTableColumnsFunc } from './types';

const entities: Entity[] = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'component1' },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'component2' },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: { name: 'component3' },
  },
];

describe('CatalogTable component', () => {
  const mockApis = TestApiRegistry.from([
    starredEntitiesApiRef,
    new MockStarredEntitiesApi(),
  ]);

  beforeEach(() => {
    window.open = jest.fn();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('should render error message', async () => {
    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider value={{ error: new Error('error') }}>
          <CatalogTable />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );
    await expect(
      screen.findByText(/Could not fetch catalog entities./),
    ).resolves.toBeInTheDocument();
  });

  it('should a custom title and subtitle when passed in', async () => {
    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider>
          <CatalogTable title="My Title" subtitle="My Subtitle" />
        </MockEntityListContextProvider>
      </ApiProvider>,
    );

    expect(screen.queryByText('My Title')).toBeInTheDocument();
    expect(screen.queryByText('My Subtitle')).toBeInTheDocument();
  });

  it('should display entity names when loading has finished and no error occurred', async () => {
    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider
          value={{
            entities,
            filters: {
              user: new UserListFilter(
                'owned',
                () => false,
                () => false,
              ),
              kind: new EntityKindFilter('component', 'Component'),
            },
          }}
        >
          <CatalogTable />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );
    expect(screen.getByText(/Owned Components/)).toBeInTheDocument();
    expect(screen.getByText(/\(3\)/)).toBeInTheDocument();
    expect(screen.getByText(/component1/)).toBeInTheDocument();
    expect(screen.getByText(/component2/)).toBeInTheDocument();
    expect(screen.getByText(/component3/)).toBeInTheDocument();
  });

  it('should use specified edit URL if in annotation', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'component1',
        annotations: { [ANNOTATION_EDIT_URL]: 'https://other.place' },
      },
    };

    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider value={{ entities: [entity] }}>
          <CatalogTable />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    const editButton = screen.getByTitle('Edit');

    await act(async () => {
      fireEvent.click(editButton);
    });

    expect(window.open).toHaveBeenCalledWith('https://other.place', '_blank');
  });

  it('should use specified view URL if in annotation', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'component1',
        annotations: { [ANNOTATION_VIEW_URL]: 'https://other.place' },
      },
    };

    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider value={{ entities: [entity] }}>
          <CatalogTable />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    const viewButton = screen.getByTitle('View');

    await act(async () => {
      fireEvent.click(viewButton);
    });

    expect(window.open).toHaveBeenCalledWith('https://other.place', '_blank');
  });

  it.each([
    {
      kind: 'api',
      expectedColumns: [
        'Name',
        'System',
        'Owner',
        'Type',
        'Lifecycle',
        'Namespace',
        'Description',
        'Tags',
        'Actions',
      ],
    },
    {
      kind: 'component',
      expectedColumns: [
        'Name',
        'System',
        'Owner',
        'Type',
        'Lifecycle',
        'Namespace',
        'Description',
        'Tags',
        'Actions',
      ],
    },
    {
      kind: 'domain',
      expectedColumns: ['Name', 'Owner', 'Description', 'Tags', 'Actions'],
    },
    {
      kind: 'group',
      expectedColumns: ['Name', 'Type', 'Description', 'Tags', 'Actions'],
    },
    {
      kind: 'location',
      expectedColumns: ['Name', 'Type', 'Targets', 'Actions'],
    },
    {
      kind: 'resource',
      expectedColumns: [
        'Name',
        'System',
        'Owner',
        'Type',
        'Lifecycle',
        'Namespace',
        'Description',
        'Tags',
        'Actions',
      ],
    },
    {
      kind: 'system',
      expectedColumns: ['Name', 'Owner', 'Description', 'Tags', 'Actions'],
    },
    {
      kind: 'template',
      expectedColumns: ['Name', 'Type', 'Description', 'Tags', 'Actions'],
    },
    {
      kind: 'user',
      expectedColumns: ['Name', 'Description', 'Tags', 'Actions'],
    },
    {
      kind: 'custom',
      expectedColumns: [
        'Name',
        'System',
        'Owner',
        'Type',
        'Lifecycle',
        'Namespace',
        'Description',
        'Tags',
        'Actions',
      ],
    },
    {
      kind: null,
      expectedColumns: [
        'Name',
        'System',
        'Owner',
        'Type',
        'Lifecycle',
        'Namespace',
        'Description',
        'Tags',
        'Actions',
      ],
    },
  ])(
    'should render correct columns with kind filter $kind',
    async ({ kind, expectedColumns }) => {
      const kindEntities = entities.map(e => ({
        ...e,
        kind: kind ?? e.kind,
      }));
      await renderInTestApp(
        <ApiProvider apis={mockApis}>
          <MockEntityListContextProvider
            value={{
              entities: kindEntities,
              filters: {
                kind: kind
                  ? new EntityKindFilter(kind.toLowerCase(), kind)
                  : undefined,
              },
            }}
          >
            <CatalogTable />
          </MockEntityListContextProvider>
        </ApiProvider>,
        {
          mountedRoutes: {
            '/catalog/:namespace/:kind/:name': entityRouteRef,
          },
        },
      );

      const columnHeader = screen
        .getAllByRole('button')
        .filter(c => c.tagName === 'SPAN');
      const columnHeaderLabels = columnHeader.map(c => c.textContent);
      expect(columnHeaderLabels).toEqual(expectedColumns);
    },
    20_000,
  );

  it('should render the subtitle when it is specified', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'component1',
        annotations: { [ANNOTATION_EDIT_URL]: 'https://other.place' },
      },
    };

    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider value={{ entities: [entity] }}>
          <CatalogTable subtitle="Should be rendered" />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(screen.getByText('Should be rendered')).toBeInTheDocument();
  });

  it('should render the label column with customized title and value as specified', async () => {
    const columns = [
      CatalogTable.columns.createNameColumn({ defaultKind: 'API' }),
      CatalogTable.columns.createLabelColumn('category', { title: 'Category' }),
    ];
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'API',
      metadata: {
        name: 'APIWithLabel',
        labels: { category: 'generic' },
      },
    };
    const expectedColumns = ['Name', 'Category', 'Actions'];

    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider value={{ entities: [entity] }}>
          <CatalogTable columns={columns} />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    const columnHeader = screen
      .getAllByRole('button')
      .filter(c => c.tagName === 'SPAN');
    const columnHeaderLabels = columnHeader.map(c => c.textContent);
    expect(columnHeaderLabels).toEqual(expectedColumns);

    const labelCellValue = screen.getByText('generic');
    expect(labelCellValue).toBeInTheDocument();
  });

  it('should render the label column with customized title and value as specified using function', async () => {
    const columns: CatalogTableColumnsFunc = ({
      filters,
      entities: entities1,
    }) => {
      return filters.kind?.value === 'api' && entities1.length
        ? [
            CatalogTable.columns.createNameColumn({ defaultKind: 'API' }),
            CatalogTable.columns.createLabelColumn('category', {
              title: 'Category',
            }),
          ]
        : [];
    };

    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'API',
      metadata: {
        name: 'APIWithLabel',
        labels: { category: 'generic' },
      },
    };
    const expectedColumns = ['Name', 'Category', 'Actions'];

    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider
          value={{
            entities: [entity],
            filters: {
              kind: new EntityKindFilter('api', 'API'),
            },
          }}
        >
          <CatalogTable columns={columns} />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    const columnHeader = screen
      .getAllByRole('button')
      .filter(c => c.tagName === 'SPAN');
    const columnHeaderLabels = columnHeader.map(c => c.textContent);
    expect(columnHeaderLabels).toEqual(expectedColumns);

    const labelCellValue = screen.getByText('generic');
    expect(labelCellValue).toBeInTheDocument();
  });

  it('should keep the same row elements when re-rendered with the same entities', async () => {
    const Harness = () => {
      const [rows, setRows] = useState(entities);
      return (
        <>
          <button
            type="button"
            onClick={() =>
              setRows(rows.map(e => ({ ...e, metadata: { ...e.metadata } })))
            }
          >
            Reload entities
          </button>
          <MockEntityListContextProvider value={{ entities: rows }}>
            <CatalogTable />
          </MockEntityListContextProvider>
        </>
      );
    };

    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <Harness />
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    const rowBefore = screen.getByText('component1').closest('tr');
    expect(rowBefore).not.toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByText('Reload entities'));
    });

    const rowAfter = screen.getByText('component1').closest('tr');
    expect(rowAfter).toBe(rowBefore);
  });

  it.each([
    { count: 0, title: 'Owned Components (0)' },
    { count: 1, title: 'Owned Components (1)' },
  ])(
    'uses the default title for a count of $count',
    async ({ count, title }) => {
      await renderInTestApp(
        <ApiProvider apis={mockApis}>
          <MockEntityListContextProvider
            value={{
              entities: entities.slice(0, count),
              filters: {
                user: new UserListFilter(
                  'owned',
                  () => false,
                  () => false,
                ),
                kind: new EntityKindFilter('component', 'Component'),
              },
            }}
          >
            <CatalogTable />
          </MockEntityListContextProvider>
        </ApiProvider>,
        {
          mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
        },
      );

      expect(await screen.findByText(title)).toBeInTheDocument();
    },
  );

  it.each([
    { totalItemsLoading: false, title: 'Components (3개) Owned Custom' },
    { totalItemsLoading: true, title: 'Components Owned Custom' },
  ])(
    'translates the full title as "$title"',
    async ({ totalItemsLoading, title }) => {
      const baseTranslationApi = testUtilsMockApis.translation();
      const customTranslationApi = testUtilsMockApis.translation.mock({
        translation$: ref => baseTranslationApi.translation$(ref),
        getTranslation: ref => {
          const snapshot = baseTranslationApi.getTranslation(ref);
          if (!snapshot.ready) {
            return snapshot;
          }
          return {
            ready: true as const,
            t: (key: string, options?: { kind?: string; count?: number }) => {
              if (key === 'catalogTable.loadingTitle.owned') {
                return `${options?.kind} Owned Custom`;
              }
              if (key === 'catalogTable.title.owned') {
                return `${options?.kind} (${options?.count}개) Owned Custom`;
              }
              return (snapshot.t as any)(key, options);
            },
          } as any;
        },
      });

      await renderInTestApp(
        <TestApiProvider
          apis={[
            [starredEntitiesApiRef, new MockStarredEntitiesApi()],
            [translationApiRef, customTranslationApi],
          ]}
        >
          <MockEntityListContextProvider
            value={{
              entities,
              totalItemsLoading,
              filters: {
                user: new UserListFilter(
                  'owned',
                  () => false,
                  () => false,
                ),
                kind: new EntityKindFilter('component', 'Component'),
              },
            }}
          >
            <CatalogTable />
          </MockEntityListContextProvider>
        </TestApiProvider>,
        {
          mountedRoutes: {
            '/catalog/:namespace/:kind/:name': entityRouteRef,
          },
        },
      );

      expect(await screen.findByText(title)).toBeInTheDocument();
    },
  );

  it('translates built-in kinds, skips English pluralization for non-English locales, and falls back to raw custom kinds', async () => {
    const baseTranslationApi = testUtilsMockApis.translation();
    const createMockLanguageApi = (language: string) => ({
      getLanguage: () => ({ language }),
      setLanguage: jest.fn(),
      getAvailableLanguages: () => ({ languages: ['en', 'ko'] }),
      language$: () => ({
        subscribe: () => ({ unsubscribe: () => {} }),
      }),
    });
    const customTranslationApi = testUtilsMockApis.translation.mock({
      translation$: ref => baseTranslationApi.translation$(ref),
      getTranslation: ref => {
        const snapshot = baseTranslationApi.getTranslation(ref);
        if (!snapshot.ready) {
          return snapshot;
        }
        return {
          ready: true as const,
          t: (key: string, options?: { kind?: string; count?: number }) => {
            if (
              key === 'catalogTable.kinds.component' &&
              options?.count === 1
            ) {
              return '컴포넌트';
            }
            if (key === 'catalogTable.title.starred') {
              const suffix = options?.count === 1 ? 'single' : 'many';
              return `별표 ${options?.kind ?? ''} (${
                options?.count ?? 0
              } ${suffix})`.trim();
            }
            if (key === 'catalogTable.title.all') {
              return `전체 ${options?.kind ?? ''} (${
                options?.count ?? 0
              })`.trim();
            }
            return (snapshot.t as any)(key, options);
          },
        } as any;
      },
    });

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [starredEntitiesApiRef, new MockStarredEntitiesApi()],
          [appLanguageApiRef, createMockLanguageApi('ko') as any],
          [translationApiRef, customTranslationApi],
        ]}
      >
        <MockEntityListContextProvider
          value={{
            entities: [entities[0]],
            filters: {
              user: new UserListFilter(
                'starred',
                () => false,
                () => false,
              ),
              kind: new EntityKindFilter('component', 'Component'),
            },
          }}
        >
          <CatalogTable />
        </MockEntityListContextProvider>
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(
      await screen.findByText('별표 컴포넌트 (1 single)'),
    ).toBeInTheDocument();

    const customKindEntity: Entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Widget',
      metadata: { name: 'widget1' },
    };

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [starredEntitiesApiRef, new MockStarredEntitiesApi()],
          [appLanguageApiRef, createMockLanguageApi('ko') as any],
          [translationApiRef, customTranslationApi],
        ]}
      >
        <MockEntityListContextProvider
          value={{
            entities: [customKindEntity],
            filters: {
              kind: new EntityKindFilter('widget', 'Widget'),
              type: new EntityTypeFilter('hardware'),
            },
          }}
        >
          <CatalogTable />
        </MockEntityListContextProvider>
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(
      await screen.findByText('전체 hardware Widget (1)'),
    ).toBeInTheDocument();

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [starredEntitiesApiRef, new MockStarredEntitiesApi()],
          [appLanguageApiRef, createMockLanguageApi('en-US') as any],
        ]}
      >
        <MockEntityListContextProvider
          value={{
            entities: [customKindEntity],
            filters: {
              user: new UserListFilter(
                'team' as UserListFilter['value'],
                () => false,
                () => false,
              ),
              kind: new EntityKindFilter('widget', 'Widget'),
            },
          }}
        >
          <CatalogTable />
        </MockEntityListContextProvider>
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(await screen.findByText('Team Widgets (1)')).toBeInTheDocument();
  });

  it('hides stale count while totalItems is still loading after rows load', async () => {
    await renderInTestApp(
      <ApiProvider apis={mockApis}>
        <MockEntityListContextProvider
          value={{
            entities,
            loading: false,
            totalItemsLoading: true,
            filters: {
              kind: new EntityKindFilter('component', 'Component'),
            },
          }}
        >
          <CatalogTable />
        </MockEntityListContextProvider>
      </ApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(await screen.findByText('All Components')).toBeInTheDocument();
    expect(screen.queryByText(/\(0\)|\(3\)/)).not.toBeInTheDocument();
    expect(screen.getByTestId('loading-indicator')).toBeInTheDocument();
  });
});
