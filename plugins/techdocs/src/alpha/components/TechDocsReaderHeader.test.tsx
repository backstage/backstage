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
import { ReactNode } from 'react';
import { act, waitFor } from '@testing-library/react';

import { CompoundEntityRef } from '@backstage/catalog-model';
import {
  entityPresentationApiRef,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import {
  techdocsApiRef,
  TechDocsReaderPageProvider,
} from '@backstage/plugin-techdocs-react';
import {
  renderInTestApp,
  TestApiProvider,
  mockApis,
} from '@backstage/test-utils';
import { configApiRef } from '@backstage/core-plugin-api';

import { rootRouteRef } from '../../routes';

import { TechDocsReaderHeader } from './TechDocsReaderHeader';
import { TechDocsReaderDocumentTitle } from './TechDocsReaderDocumentTitle';

const mockEntityMetadata = {
  locationMetadata: {
    type: 'github',
    target: 'https://example.com/',
  },
  apiVersion: 'v1',
  kind: 'test',
  metadata: {
    name: 'test-name',
    namespace: 'test-namespace',
  },
  spec: {
    owner: 'test',
  },
};

const mockTechDocsMetadata = {
  site_name: 'test-site-name',
  site_description: 'test-site-desc',
};

let useParamsPath = '/';
jest.mock('react-router-dom', () => {
  return {
    ...(jest.requireActual('react-router-dom') as any),
    useParams: () => ({ '*': useParamsPath }),
  };
});

const mockUsePageTitle = jest.fn();
const mockUseNestedPageTitle = jest.fn();
jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  usePageTitle: (title: string | undefined) => mockUsePageTitle(title),
  useNestedPageTitle: (title: string | undefined) =>
    mockUseNestedPageTitle(title),
}));

const getEntityMetadata = jest.fn();
const getTechDocsMetadata = jest.fn();

const techdocsApiMock = {
  getEntityMetadata,
  getTechDocsMetadata,
};

const forEntity = jest.fn();

forEntity.mockReturnValue({
  snapshot: {
    primaryTitle: 'Test Entity',
  },
});

const entityPresentationApiMock = {
  forEntity,
};

const configApiMock = mockApis.config();

const Wrapper = ({
  entityRef = {
    kind: mockEntityMetadata.kind,
    name: mockEntityMetadata.metadata.name,
    namespace: mockEntityMetadata.metadata.namespace!!,
  },
  children,
}: {
  entityRef?: CompoundEntityRef;
  children: ReactNode;
}) => (
  <TestApiProvider
    apis={[
      [techdocsApiRef, techdocsApiMock],
      [entityPresentationApiRef, entityPresentationApiMock],
      [configApiRef, configApiMock],
    ]}
  >
    <TechDocsReaderPageProvider entityRef={entityRef}>
      {children}
    </TechDocsReaderPageProvider>
  </TestApiProvider>
);

const mountedRoutes = {
  '/catalog/:namespace/:kind/:name/*': entityRouteRef,
  '/docs': rootRouteRef,
};

describe('<TechDocsReaderHeader withSearch={false} />', () => {
  beforeEach(() => {
    useParamsPath = '/';
    jest.clearAllMocks();
    forEntity.mockReturnValue({
      snapshot: { primaryTitle: 'Test Entity' },
    });
  });

  it('should render the header with site name as title', async () => {
    getEntityMetadata.mockResolvedValue(mockEntityMetadata);
    getTechDocsMetadata.mockResolvedValue(mockTechDocsMetadata);

    const rendered = await renderInTestApp(
      <Wrapper>
        <TechDocsReaderHeader withSearch={false} />
      </Wrapper>,
      { mountedRoutes },
    );

    expect(await rendered.findByText('test-site-name')).toBeInTheDocument();
  });

  it('should not render the header if entity metadata is missing', async () => {
    getEntityMetadata.mockResolvedValue(undefined);

    const rendered = await renderInTestApp(
      <Wrapper>
        <TechDocsReaderHeader withSearch={false} />
      </Wrapper>,
      { mountedRoutes },
    );

    expect(rendered.container.innerHTML).not.toContain('header');
  });

  it('should not render the header if techdocs metadata is missing', async () => {
    getTechDocsMetadata.mockResolvedValue(undefined);

    const rendered = await renderInTestApp(
      <Wrapper>
        <TechDocsReaderHeader withSearch={false} />
      </Wrapper>,
      { mountedRoutes },
    );

    expect(rendered.container.innerHTML).not.toContain('header');
  });

  it('should render a source link for remote docs', async () => {
    getEntityMetadata.mockResolvedValue(mockEntityMetadata);
    getTechDocsMetadata.mockResolvedValue(mockTechDocsMetadata);

    const rendered = await renderInTestApp(
      <Wrapper>
        <TechDocsReaderHeader withSearch={false} />
      </Wrapper>,
      { mountedRoutes },
    );

    const sourceLink = await rendered.findByRole('link', {
      name: 'View source',
    });
    expect(sourceLink).toHaveAttribute('href', 'https://example.com/');
    expect(sourceLink).toHaveAttribute('target', '_blank');
  });

  it('should not render a source link for local docs', async () => {
    getEntityMetadata.mockResolvedValue({
      ...mockEntityMetadata,
      locationMetadata: { type: 'dir', target: '/local/path' },
    });
    getTechDocsMetadata.mockResolvedValue(mockTechDocsMetadata);

    const rendered = await renderInTestApp(
      <Wrapper>
        <TechDocsReaderHeader withSearch={false} />
      </Wrapper>,
      { mountedRoutes },
    );

    await rendered.findByText('test-site-name');
    expect(
      rendered.queryByRole('link', { name: 'View source' }),
    ).not.toBeInTheDocument();
  });

  it('should set the page title to the entity and the current documentation page', async () => {
    getEntityMetadata.mockResolvedValue(mockEntityMetadata);
    getTechDocsMetadata.mockResolvedValue(mockTechDocsMetadata);

    useParamsPath = 'foo/bar/baz/';
    await renderInTestApp(
      <Wrapper>
        <TechDocsReaderDocumentTitle />
      </Wrapper>,
      { mountedRoutes },
    );

    await waitFor(() => {
      expect(mockUsePageTitle).toHaveBeenLastCalledWith('Test Entity');
      expect(mockUseNestedPageTitle).toHaveBeenLastCalledWith('Baz');
    });
  });

  it('should follow entity presentation updates in the page title', async () => {
    getEntityMetadata.mockResolvedValue(mockEntityMetadata);
    getTechDocsMetadata.mockResolvedValue(mockTechDocsMetadata);
    let emit: (snapshot: { primaryTitle: string }) => void = () => {};
    const updates = {
      subscribe(observer: { next(s: { primaryTitle: string }): void }) {
        emit = s => observer.next(s);
        return { unsubscribe() {}, closed: false };
      },
    };
    forEntity.mockReturnValue({
      snapshot: { primaryTitle: 'test-entity' },
      update$: updates,
    });

    await renderInTestApp(
      <Wrapper>
        <TechDocsReaderDocumentTitle />
      </Wrapper>,
      { mountedRoutes },
    );

    await waitFor(() =>
      expect(mockUsePageTitle).toHaveBeenLastCalledWith('test-entity'),
    );
    act(() => emit({ primaryTitle: 'Test Entity' }));
    await waitFor(() =>
      expect(mockUsePageTitle).toHaveBeenLastCalledWith('Test Entity'),
    );
  });
});
