/*
 * Copyright 2025 The Backstage Authors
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
import { render, renderHook, waitFor } from '@testing-library/react';
import { configApiRef } from '@backstage/core-plugin-api';
import { scmIntegrationsApiRef } from '@backstage/integration-react';
import { techdocsStorageApiRef } from '@backstage/plugin-techdocs-react';
import { mockApis, TestApiProvider } from '@backstage/test-utils';

// We need to mock react-router-dom hooks used by useInitialRedirect
import { useLocation, useNavigate, useParams } from 'react-router-dom';

// Import the module from which the hook is defined
import {
  getSecondarySidebarRightOffset,
  useInitialRedirect,
  useTechDocsReaderDom,
} from './dom';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useLocation: jest.fn(),
  useNavigate: jest.fn(),
  useParams: jest.fn(),
}));

const useTechDocsReader = jest.fn();
jest.mock('../TechDocsReaderProvider', () => ({
  ...jest.requireActual('../TechDocsReaderProvider'),
  useTechDocsReader: () => useTechDocsReader(),
}));

const useTechDocsReaderPage = jest.fn();
jest.mock('@backstage/plugin-techdocs-react', () => ({
  ...jest.requireActual('@backstage/plugin-techdocs-react'),
  useShadowDomStylesLoading: () => false,
  useTechDocsReaderPage: () => useTechDocsReaderPage(),
}));

const transform = jest.fn();
const identity = (element: Element) => element;
jest.mock('../../transformers', () => ({
  ...jest.requireActual('../../transformers'),
  transform: (...args: any[]) => transform(...args),
  useSanitizerTransformer: () => identity,
  useStylesTransformer: () => identity,
}));

describe('useInitialRedirect', () => {
  const mockNavigate = jest.fn();

  beforeEach(() => {
    // Reset mocks before each test
    mockNavigate.mockReset();
    (useNavigate as jest.Mock).mockReturnValue(mockNavigate);
    (useLocation as jest.Mock).mockReturnValue({
      pathname: '/docs/default/Component/backstage-demo',
    });
    // Simulate that no current path is provided
    (useParams as jest.Mock).mockReturnValue({ '*': '' });
  });

  const TestComponent: React.FC<{ defaultPath?: string }> = ({
    defaultPath,
  }) => {
    // Call hook that should trigger a redirect on mount only if defaultPath is a non-empty string.
    useInitialRedirect(defaultPath);
    return <div>Test</div>;
  };

  it('should not navigate when defaultPath is undefined', () => {
    render(<TestComponent defaultPath={undefined} />);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should navigate when defaultPath is a non-empty string', () => {
    render(<TestComponent defaultPath="/overview" />);
    expect(mockNavigate).toHaveBeenCalledWith(
      '/docs/default/Component/backstage-demo/overview',
      { replace: true },
    );
  });

  it('should not navigate if currPath is non-empty', () => {
    // Override useParams to simulate a non-empty currPath
    (useParams as jest.Mock).mockReturnValue({ '*': 'existing-path' });
    render(<TestComponent defaultPath={undefined} />);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('getSecondarySidebarRightOffset', () => {
  const createContainer = (right: number) => {
    const container = document.createElement('div');
    container.getBoundingClientRect = () => ({ right } as DOMRect);
    return container;
  };

  beforeEach(() => {
    jest
      .spyOn(document.documentElement, 'clientWidth', 'get')
      .mockReturnValue(2400);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should keep the minimum offset when the container fills the viewport', () => {
    expect(getSecondarySidebarRightOffset(createContainer(2380), 24)).toBe(24);
  });

  it('should align with the container when it is narrower than the viewport', () => {
    expect(getSecondarySidebarRightOffset(createContainer(2252), 24)).toBe(148);
  });
});

describe('useTechDocsReaderDom', () => {
  const entityRef = {
    kind: 'Component',
    namespace: 'default',
    name: 'example',
  };

  const wrapper = ({ children }: { children: ReactNode }) => (
    <TestApiProvider
      apis={[
        [configApiRef, mockApis.config()],
        [scmIntegrationsApiRef, {}],
        [techdocsStorageApiRef, {}],
      ]}
    >
      {children}
    </TestApiProvider>
  );

  beforeEach(() => {
    (useNavigate as jest.Mock).mockReturnValue(jest.fn());
    (useLocation as jest.Mock).mockReturnValue({
      pathname: '/docs/default/component/example',
    });
    (useParams as jest.Mock).mockReturnValue({ '*': '' });
    useTechDocsReader.mockReturnValue({
      state: 'cached',
      path: '',
      content: '<html></html>',
    });
    jest.spyOn(window, 'scroll').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should reposition the sidebars once the entity metadata has loaded', async () => {
    let domTop = 100;
    const dom = document.createElement('html');
    dom.innerHTML = '<body><div class="md-sidebar"></div></body>';
    dom.getBoundingClientRect = () => ({ top: domTop } as DOMRect);
    const sidebar = dom.querySelector<HTMLElement>('.md-sidebar')!;
    transform.mockResolvedValue(dom);
    useTechDocsReaderPage.mockReturnValue({
      entityMetadata: { loading: true },
    });

    const { rerender } = renderHook(() => useTechDocsReaderDom(entityRef), {
      wrapper,
    });
    await waitFor(() => expect(sidebar.style.top).toBe('100px'));

    // the entity card renders above the docs once its metadata has loaded
    domTop = 250;
    useTechDocsReaderPage.mockReturnValue({
      entityMetadata: { loading: false },
    });
    rerender();

    await waitFor(() => expect(sidebar.style.top).toBe('250px'));
  });
});
