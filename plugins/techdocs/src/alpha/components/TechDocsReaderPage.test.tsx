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
import { Entity } from '@backstage/catalog-model';
import {
  catalogApiRef,
  entityRouteRef,
  EntityProvider,
} from '@backstage/plugin-catalog-react';
import { FlatRoutes } from '@backstage/core-app-api';
import { Route, useLocation } from 'react-router-dom';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { MockSearchApi, searchApiRef } from '@backstage/plugin-search-react';
import {
  techdocsApiRef,
  TechDocsAddonLocations,
  type TechDocsAddonOptions,
} from '@backstage/plugin-techdocs-react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import {
  configApiRef,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/core-plugin-api';
import {
  TECHDOCS_EXTERNAL_ANNOTATION,
  TECHDOCS_EXTERNAL_PATH_ANNOTATION,
} from '@backstage/plugin-techdocs-common';

const useTechDocsReaderDom = jest.fn();
jest.mock('../../reader/components/TechDocsReaderPageContent/dom', () => ({
  ...jest.requireActual(
    '../../reader/components/TechDocsReaderPageContent/dom',
  ),
  useTechDocsReaderDom: (...args: any[]) => useTechDocsReaderDom(...args),
}));
const useReaderState = jest.fn();
jest.mock('../../reader/components/useReaderState', () => ({
  ...jest.requireActual('../../reader/components/useReaderState'),
  useReaderState: (...args: any[]) => useReaderState(...args),
}));
jest.mock('@backstage/plugin-techdocs-react', () => ({
  ...jest.requireActual('@backstage/plugin-techdocs-react'),
  useShadowDomStylesLoading: () => false,
  useShadowRootElements: () => [],
}));

import { rootCatalogDocsRouteRef, rootDocsRouteRef } from '../../routes';
import {
  TechDocsEntityContent,
  TechDocsReaderPage,
} from './TechDocsReaderPage';

const entity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'test-name',
    namespace: 'test-namespace',
    annotations: { 'backstage.io/techdocs-ref': 'dir:.' },
  },
  spec: { owner: 'test' },
};

const getEntityMetadata = jest.fn();
const getTechDocsMetadata = jest.fn();

const addonOptions: TechDocsAddonOptions[] = [
  {
    name: 'ProbeAddon',
    location: TechDocsAddonLocations.Subheader,
    component: () => <div>ADDON_RENDERED</div>,
  },
  {
    name: 'HeaderAddon',
    location: TechDocsAddonLocations.Header,
    component: () => <div>HEADER_ADDON_RENDERED</div>,
  },
];

const mountedRoutes = {
  '/docs/:namespace/:kind/:name/*': rootDocsRouteRef,
  '/catalog/:namespace/:kind/:name/*': entityRouteRef,
  // Takes no params, so it cannot be mounted on a parameterised path.
  '/docs-tab': rootCatalogDocsRouteRef,
};

const mockSearchApi = new MockSearchApi({
  results: [
    {
      type: 'techdocs',
      document: {
        location: '/docs/test-namespace/Component/test-name/getting-started',
        title: 'Getting Started',
        text: 'This guide helps you get started.',
      },
    },
  ],
});

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="current-location">{location.pathname}</div>;
};

const renderPage = (options: {
  routePath: string;
  routeEntry: string;
  element: JSX.Element;
  entityOverride?: Entity;
}) => {
  const activeEntity = options.entityOverride ?? entity;
  return renderInTestApp(
    <TestApiProvider
      apis={[
        [techdocsApiRef, { getEntityMetadata, getTechDocsMetadata }],
        [catalogApiRef, catalogApiMock({ entities: [activeEntity] })],
        [discoveryApiRef, mockApis.discovery()],
        [searchApiRef, mockSearchApi],
        [
          fetchApiRef,
          {
            fetch: jest.fn().mockResolvedValue({
              ok: true,
              json: jest.fn().mockResolvedValue({
                expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
              }),
            }),
          },
        ],
        [
          configApiRef,
          mockApis.config({
            data: {
              app: { baseUrl: 'http://localhost:3000' },
              backend: { baseUrl: 'http://localhost:7007' },
            },
          }),
        ],
      ]}
    >
      <EntityProvider entity={activeEntity}>
        <LocationDisplay />
        <FlatRoutes>
          <Route path={options.routePath} element={options.element} />
          <Route path="/docs-tab/*" element={<div>DOCS_TAB_ROUTE</div>} />
        </FlatRoutes>
      </EntityProvider>
    </TestApiProvider>,
    { mountedRoutes, routeEntries: [options.routeEntry] },
  );
};

beforeEach(() => {
  getEntityMetadata.mockResolvedValue({
    ...entity,
    locationMetadata: { type: 'github', target: 'https://example.com/' },
  });
  getTechDocsMetadata.mockResolvedValue({
    site_name: 'test-site-name',
    site_description: 'test-site-desc',
  });
  useTechDocsReaderDom.mockReturnValue(document.createElement('html'));
  useReaderState.mockReturnValue({ state: 'cached' });
});

afterEach(() => {
  jest.clearAllMocks();
});

describe('<TechDocsReaderPage />', () => {
  it('renders addons alongside the documentation', async () => {
    await renderPage({
      routePath: '/docs/:namespace/:kind/:name/*',
      routeEntry: '/docs/test-namespace/Component/test-name',
      element: (
        <TechDocsReaderPage
          addonOptions={addonOptions}
          withSearch={false}
          withHeader={false}
          withFeedbackLink={false}
        />
      ),
    });

    expect(await screen.findByText('ADDON_RENDERED')).toBeInTheDocument();
    expect(
      await screen.findByTestId('techdocs-native-shadowroot'),
    ).toBeInTheDocument();
  });
});

describe('<TechDocsEntityContent />', () => {
  it('renders BUI search, source link, and header and subheader addons alongside documentation', async () => {
    const user = userEvent.setup();

    await renderPage({
      routePath: '/catalog/:namespace/:kind/:name/docs/*',
      routeEntry: '/catalog/test-namespace/Component/test-name/docs',
      element: (
        <TechDocsEntityContent
          addonOptions={addonOptions}
          withFeedbackLink={false}
        />
      ),
    });

    expect(await screen.findByText('ADDON_RENDERED')).toBeInTheDocument();
    expect(
      await screen.findByText('HEADER_ADDON_RENDERED'),
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('techdocs-native-shadowroot'),
    ).toBeInTheDocument();

    const sourceLink = await screen.findByRole('link', {
      name: 'View source',
    });
    expect(sourceLink).toHaveAttribute('href', 'https://example.com/');
    expect(sourceLink).toHaveAttribute('target', '_blank');

    const searchInput = screen.getByRole('searchbox', { name: 'Search docs' });
    await user.type(searchInput, 'getting');
    const resultOption = await screen.findByText('Getting Started');
    await user.click(resultOption);

    expect(await screen.findByText('DOCS_TAB_ROUTE')).toBeInTheDocument();
    expect(screen.getByTestId('current-location')).toHaveTextContent(
      '/docs-tab/getting-started',
    );
  });

  it('hides source link for local docs and supports empty state', async () => {
    getEntityMetadata.mockResolvedValue({
      ...entity,
      locationMetadata: { type: 'dir', target: '/local/path' },
    });

    await renderPage({
      routePath: '/catalog/:namespace/:kind/:name/docs/*',
      routeEntry: '/catalog/test-namespace/Component/test-name/docs',
      element: (
        <TechDocsEntityContent
          addonOptions={addonOptions}
          withFeedbackLink={false}
        />
      ),
    });

    expect(
      await screen.findByText('HEADER_ADDON_RENDERED'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'View source' }),
    ).not.toBeInTheDocument();
  });

  it('renders custom emptyState when entity has no techdocs annotations', async () => {
    await renderPage({
      routePath: '/catalog/:namespace/:kind/:name/docs/*',
      routeEntry: '/catalog/test-namespace/Component/test-name/docs',
      entityOverride: {
        ...entity,
        metadata: {
          name: 'test-name',
          namespace: 'test-namespace',
        },
      },
      element: (
        <TechDocsEntityContent
          addonOptions={addonOptions}
          emptyState={<div>NO_TECHDOCS_ANNOTATION</div>}
          withFeedbackLink={false}
        />
      ),
    });

    expect(
      await screen.findByText('NO_TECHDOCS_ANNOTATION'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('searchbox', { name: 'Search docs' }),
    ).not.toBeInTheDocument();
  });

  it('forwards external entityRef and defaultPath annotations', async () => {
    await renderPage({
      routePath: '/catalog/:namespace/:kind/:name/docs/*',
      routeEntry: '/catalog/test-namespace/Component/test-name/docs',
      entityOverride: {
        ...entity,
        metadata: {
          name: 'test-name',
          namespace: 'test-namespace',
          annotations: {
            [TECHDOCS_EXTERNAL_ANNOTATION]: 'component:other-ns/external-docs',
            [TECHDOCS_EXTERNAL_PATH_ANNOTATION]: '/sub-path',
          },
        },
      },
      element: (
        <TechDocsEntityContent
          addonOptions={addonOptions}
          withFeedbackLink={false}
        />
      ),
    });

    expect(
      await screen.findByTestId('techdocs-native-shadowroot'),
    ).toBeInTheDocument();
    expect(useTechDocsReaderDom).toHaveBeenCalledWith(
      {
        kind: 'component',
        namespace: 'other-ns',
        name: 'external-docs',
      },
      {
        defaultPath: '/sub-path',
        withFeedbackLink: false,
      },
    );
  });

  it('hides toolbar when techdocs metadata is missing', async () => {
    getTechDocsMetadata.mockRejectedValue(new Error('Not found'));

    await renderPage({
      routePath: '/catalog/:namespace/:kind/:name/docs/*',
      routeEntry: '/catalog/test-namespace/Component/test-name/docs',
      element: (
        <TechDocsEntityContent
          addonOptions={addonOptions}
          withFeedbackLink={false}
        />
      ),
    });

    expect(
      await screen.findByTestId('techdocs-native-shadowroot'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('searchbox', { name: 'Search docs' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('HEADER_ADDON_RENDERED')).not.toBeInTheDocument();
  });

  it('omits search when withSearch is false', async () => {
    await renderPage({
      routePath: '/catalog/:namespace/:kind/:name/docs/*',
      routeEntry: '/catalog/test-namespace/Component/test-name/docs',
      element: (
        <TechDocsEntityContent
          addonOptions={addonOptions}
          withSearch={false}
          withFeedbackLink={false}
        />
      ),
    });

    expect(
      await screen.findByText('HEADER_ADDON_RENDERED'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('searchbox', { name: 'Search docs' }),
    ).not.toBeInTheDocument();
  });
});
