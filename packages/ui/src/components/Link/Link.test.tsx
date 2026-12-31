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

import { TestRouter } from '../../testUtils/TestRouter';
import {
  createVersionedValueMap,
  type VersionedValue,
} from '@backstage/version-bridge';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useMemo, type PropsWithChildren } from 'react';
import * as ProviderReactAria from 'react-aria';
import { RouterProvider } from 'react-aria-components';
import {
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom';
import { BUIContext, type BUIContextVersions } from '../../provider/BUIContext';
import { BUIProvider } from '../../provider/BUIProvider';
import { useTestHref } from '../../testUtils/TestRouter';
import { Link } from './Link';

const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;

function LocationStatus() {
  const location = useLocation();
  const navigationType = useNavigationType();
  return (
    <span role="status">
      {location.pathname}
      {location.search}
      {location.hash}:{navigationType}:{location.state?.source}
    </span>
  );
}

function HistoryBackButton() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Back</button>;
}

function OldBUIProvider({ children }: PropsWithChildren) {
  const navigate = useNavigate();
  const value = useMemo(
    () =>
      createVersionedValueMap({
        1: { useAnalytics: undefined },
      }) as VersionedValue<BUIContextVersions>,
    [],
  );

  return (
    <RouterProvider navigate={navigate} useHref={useTestHref}>
      <BUIContext.Provider value={value}>{children}</BUIContext.Provider>
    </RouterProvider>
  );
}

function createRouterWrapper({
  entry = '/app/catalog/entity/docs',
  provider = 'new',
}: {
  entry?: string;
  provider?: 'new' | 'old';
} = {}) {
  return function RouterWrapper({ children }: PropsWithChildren) {
    const content = (
      <>
        <Routes>
          <Route path="catalog" element={<Outlet />}>
            <Route path="entity" element={<Outlet />}>
              <Route path="docs/*" element={children} />
            </Route>
          </Route>
          <Route path="*" element={null} />
        </Routes>
        <LocationStatus />
      </>
    );

    return (
      <TestRouter
        basename="/app"
        initialEntries={[entry]}
        future={routerFuture}
      >
        {provider === 'new' ? (
          <BUIProvider>{content}</BUIProvider>
        ) : (
          <OldBUIProvider>{content}</OldBUIProvider>
        )}
      </TestRouter>
    );
  };
}

describe('Link', () => {
  it.each(['new', 'old'] as const)(
    'navigates client-side under the %s provider and applies the basename once',
    provider => {
      render(<Link href="/catalog/overview">Overview</Link>, {
        wrapper: createRouterWrapper({ provider }),
      });

      const link = screen.getByRole('link', { name: 'Overview' });
      expect(link).toHaveAttribute('href', '/app/catalog/overview');
      fireEvent.click(link);
      expect(screen.getByRole('status')).toHaveTextContent('/catalog/overview');
    },
  );

  it.each([
    ['child', '/catalog/entity/docs/child'],
    ['.', '/catalog/entity/docs'],
    ['..', '/catalog/entity'],
    ['?tab=docs', '/catalog/entity/docs?tab=docs'],
    ['#api', '/catalog/entity/docs#api'],
  ])('preserves relative destination %s', (href, expectedLocation) => {
    render(<Link href={href}>Destination</Link>, {
      wrapper: createRouterWrapper(),
    });

    fireEvent.click(screen.getByRole('link', { name: 'Destination' }));
    expect(screen.getByRole('status')).toHaveTextContent(expectedLocation);
  });

  it('renders a native relative anchor outside React Router', () => {
    render(
      <>
        <Link href="../entity?tab=docs#api">Destination</Link>
        <Link href="">Current document</Link>
      </>,
    );
    expect(screen.getByText('Current document')).toHaveAttribute('href', '');

    expect(screen.getByRole('link', { name: 'Destination' })).toHaveAttribute(
      'href',
      '../entity?tab=docs#api',
    );
  });

  it('preserves refs and accessibility properties', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Link
        ref={ref}
        href="/catalog/overview"
        aria-label="Catalog overview"
        aria-current="page"
      >
        Overview
      </Link>,
      { wrapper: createRouterWrapper() },
    );

    const link = screen.getByRole('link', { name: 'Catalog overview' });
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveAttribute('data-variant', 'body-medium');
    expect(link).toHaveAttribute('data-weight', 'regular');
    expect(link).toHaveAttribute('data-color', 'primary');
  });

  it('reports the caller raw href to analytics', () => {
    const captureEvent = jest.fn();
    const wrapper = ({ children }: PropsWithChildren) => (
      <TestRouter
        basename="/app"
        initialEntries={['/app/catalog/entity/docs']}
        future={routerFuture}
      >
        <BUIProvider useAnalytics={() => ({ captureEvent })}>
          <Routes>
            <Route path="catalog/entity/docs/*" element={children} />
          </Routes>
        </BUIProvider>
      </TestRouter>
    );
    render(<Link href="child">Child</Link>, { wrapper });

    fireEvent.click(screen.getByRole('link', { name: 'Child' }));
    expect(captureEvent).toHaveBeenCalledWith('click', 'Child', {
      attributes: { to: 'child' },
    });
  });

  it('does not consume modifier clicks', () => {
    render(<Link href="child">Child</Link>, {
      wrapper: createRouterWrapper(),
    });
    const link = screen.getByRole('link', { name: 'Child' });

    fireEvent.click(link, { metaKey: true });
    expect(screen.getByRole('status')).toHaveTextContent(
      '/catalog/entity/docs',
    );
    fireEvent.click(link, { ctrlKey: true });
    expect(screen.getByRole('status')).toHaveTextContent(
      '/catalog/entity/docs',
    );
    fireEvent.click(link, { shiftKey: true });
    expect(screen.getByRole('status')).toHaveTextContent(
      '/catalog/entity/docs',
    );
    fireEvent.click(link, { altKey: true });
    expect(screen.getByRole('status')).toHaveTextContent(
      '/catalog/entity/docs',
    );
  });

  it.each([
    ['_blank', '_blank'],
    ['preview', 'preview'],
    ['_parent', '_parent'],
    ['_top', '_top'],
  ])('leaves target %s navigation to the browser', (_name, target) => {
    render(
      <Link href="/catalog/overview" target={target}>
        Overview
      </Link>,
      { wrapper: createRouterWrapper() },
    );

    const link = screen.getByRole('link', { name: 'Overview' });
    expect(link).toHaveAttribute('href', '/app/catalog/overview');
    expect(link).toHaveAttribute('target', target);
  });

  it('keeps _self navigation client-side', () => {
    render(
      <Link href="/catalog/overview" target="_self">
        Overview
      </Link>,
      { wrapper: createRouterWrapper() },
    );

    fireEvent.click(screen.getByRole('link', { name: 'Overview' }));
    expect(screen.getByRole('status')).toHaveTextContent('/catalog/overview');
  });

  it.each([
    [true, 'https://backstage.io/docs', 'https://backstage.io/docs'],
    ['always', '/catalog/overview', '/app/catalog/overview'],
    ['always', 'mailto:owner@example.test', 'mailto:owner@example.test'],
    ['auto', 'https://backstage.io/docs', 'https://backstage.io/docs'],
    ['auto', 'http://backstage.io/docs', 'http://backstage.io/docs'],
    [undefined, 'HTTPS://backstage.io', 'HTTPS://backstage.io'],
  ] as const)(
    'marks external=%s link %s as external without opening a new tab',
    (external, href, expectedHref) => {
      render(
        <Link href={href} external={external}>
          Docs
        </Link>,
        { wrapper: createRouterWrapper() },
      );

      const link = screen.getByRole('link', { name: 'Docs' });
      expect(link).toHaveAttribute('href', expectedHref);
      expect(link).not.toHaveAttribute('target');
      expect(link).toHaveAttribute('rel', 'noreferrer noopener');
      expect(link).toHaveAttribute('data-external', 'true');
      expect(link).not.toHaveAttribute('external');
      expect(link.querySelector('svg')).toBeNull();

      // The icon is a link of its own that opens the same destination in a
      // new tab, so the main link can stay in the current tab.
      const newTabLink = screen.getByRole('link', {
        name: 'Open Docs in a new tab',
      });
      expect(screen.getAllByRole('link')).toEqual([link, newTabLink]);
      expect(newTabLink).toHaveAttribute('href', expectedHref);
      expect(newTabLink).toHaveAttribute('target', '_blank');
      expect(newTabLink).toHaveAttribute('rel', 'noreferrer noopener');
      expect(newTabLink.querySelector('svg')).toHaveAttribute(
        'aria-hidden',
        'true',
      );

      fireEvent.click(newTabLink);
      expect(screen.getByRole('status')).toHaveTextContent(
        '/catalog/entity/docs',
      );
    },
  );

  it('passes target to the anchor and only opens a new tab when asked to', () => {
    render(
      <>
        <Link href="https://backstage.io/docs">Same tab</Link>
        <Link href="https://backstage.io/docs" target="_blank">
          New tab
        </Link>
        <Link href="https://backstage.io/docs" target="preview">
          Named tab
        </Link>
        <Link href="/catalog/overview" target="_blank">
          Internal new tab
        </Link>
      </>,
      { wrapper: createRouterWrapper() },
    );

    expect(screen.getByRole('link', { name: 'Same tab' })).not.toHaveAttribute(
      'target',
    );
    expect(
      screen.getByRole('link', { name: 'Open Same tab in a new tab' }),
    ).toHaveAttribute('target', '_blank');

    // A link that already opens in a new tab keeps the icon as a plain
    // indicator instead of adding a second link with the same behavior.
    const newTab = screen.getByRole('link', { name: 'New tab' });
    expect(newTab).toHaveAttribute('target', '_blank');
    expect(newTab).toHaveAttribute('rel', 'noreferrer noopener');
    expect(newTab.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(
      screen.queryByRole('link', { name: 'Open New tab in a new tab' }),
    ).toBeNull();

    expect(screen.getByRole('link', { name: 'Named tab' })).toHaveAttribute(
      'target',
      'preview',
    );
    expect(
      screen.getByRole('link', { name: 'Open Named tab in a new tab' }),
    ).toHaveAttribute('target', '_blank');

    const internal = screen.getByRole('link', { name: 'Internal new tab' });
    expect(internal).toHaveAttribute('target', '_blank');
    expect(internal).not.toHaveAttribute('rel');
    expect(internal.querySelector('svg')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(6);
  });

  it('lets callers override the default rel of external links', () => {
    render(
      <>
        <Link href="https://backstage.io/docs" rel="me">
          Custom
        </Link>
        <Link href="https://backstage.io/docs" rel="">
          Empty
        </Link>
        <Link href="/catalog/overview" rel="help">
          Internal
        </Link>
      </>,
      { wrapper: createRouterWrapper() },
    );

    expect(screen.getByRole('link', { name: 'Custom' })).toHaveAttribute(
      'rel',
      'me',
    );
    expect(
      screen.getByRole('link', { name: 'Open Custom in a new tab' }),
    ).toHaveAttribute('rel', 'me');
    expect(screen.getByRole('link', { name: 'Empty' })).toHaveAttribute(
      'rel',
      '',
    );
    expect(
      screen.getByRole('link', { name: 'Open Empty in a new tab' }),
    ).toHaveAttribute('rel', '');
    expect(screen.getByRole('link', { name: 'Internal' })).toHaveAttribute(
      'rel',
      'help',
    );
  });

  it('labels and tracks the new tab link like the link it belongs to', () => {
    const captureEvent = jest.fn();
    render(
      <BUIProvider useAnalytics={() => ({ captureEvent })}>
        <Link href="https://backstage.io/docs" aria-label="Backstage docs">
          Docs
        </Link>
        <Link href="https://backstage.io/blog" noTrack>
          Blog
        </Link>
      </BUIProvider>,
    );

    fireEvent.click(
      screen.getByRole('link', { name: 'Open Backstage docs in a new tab' }),
    );
    fireEvent.click(
      screen.getByRole('link', { name: 'Open Blog in a new tab' }),
    );
    expect(captureEvent).toHaveBeenCalledTimes(1);
    expect(captureEvent).toHaveBeenCalledWith('click', 'Backstage docs', {
      attributes: { to: 'https://backstage.io/docs' },
    });
  });

  it.each([
    [false, 'https://backstage.io/docs'],
    ['no', 'https://backstage.io/docs'],
    ['auto', '/catalog/overview'],
    ['auto', 'mailto:owner@example.test'],
    ['auto', 'tel:+123456789'],
    ['auto', '//cdn.example.test/file'],
    [undefined, 'ftp://example.test/file'],
  ] as const)(
    'renders external=%s link %s as a single plain link',
    (external, href) => {
      const { container } = render(
        <Link href={href} external={external}>
          Destination
        </Link>,
        { wrapper: createRouterWrapper() },
      );

      const link = screen.getByRole('link', { name: 'Destination' });
      expect(screen.getAllByRole('link')).toEqual([link]);
      expect(link.parentElement).toBe(container);
      expect(link).not.toHaveAttribute('target');
      expect(link).not.toHaveAttribute('rel');
      expect(link).not.toHaveAttribute('data-external');
      expect(link).not.toHaveAttribute('external');
      expect(container.querySelector('svg')).toBeNull();
    },
  );

  it.each(['no', 'always'] as const)(
    'keeps client-side navigation for an internal link with external="%s"',
    external => {
      render(
        <Link href="/catalog/overview" external={external}>
          Overview
        </Link>,
        { wrapper: createRouterWrapper() },
      );

      fireEvent.click(screen.getByRole('link', { name: 'Overview' }));
      expect(screen.getByRole('status')).toHaveTextContent('/catalog/overview');
    },
  );

  it.each([
    ['https://example.test/docs', undefined],
    ['mailto:owner@example.test', undefined],
    ['tel:+123456789', undefined],
    ['sms:+123456789', undefined],
    ['ftp://example.test/file', undefined],
    ['vscode://file/workspace', undefined],
    ['//cdn.example.test/file', undefined],
    ['/catalog/export', true],
    ['/catalog/export', 'catalog.yaml'],
  ])('preserves browser-owned href %s and download %s', (href, download) => {
    render(
      <Link href={href} download={download}>
        Destination
      </Link>,
      { wrapper: createRouterWrapper() },
    );

    const link = screen.getByRole('link', { name: 'Destination' });
    expect(link).toHaveAttribute(
      'href',
      href.startsWith('/') && !href.startsWith('//') ? `/app${href}` : href,
    );
    if (download !== undefined) {
      expect(link).toHaveAttribute(
        'download',
        download === true ? '' : download,
      );
    }
  });

  it.each(['new'] as const)(
    'navigates with the actual Link from an isolated BUI graph under the %s provider',
    provider => {
      const sharedReact = jest.requireActual<typeof import('react')>('react');
      const sharedReactDom =
        jest.requireActual<typeof import('react-dom')>('react-dom');
      const sharedReactDomClient =
        jest.requireActual<typeof import('react-dom/client')>(
          'react-dom/client',
        );
      const sharedReactRouter =
        jest.requireActual<typeof import('react-router')>('react-router');
      const sharedReactRouterDom =
        jest.requireActual<typeof import('react-router-dom')>(
          'react-router-dom',
        );
      let IsolatedLink!: typeof Link;
      let IsolatedReactAria!: typeof ProviderReactAria;

      jest.isolateModules(() => {
        jest.doMock('react', () => sharedReact);
        jest.doMock('react-dom', () => sharedReactDom);
        jest.doMock('react-dom/client', () => sharedReactDomClient);
        jest.doMock('react-router', () => sharedReactRouter);
        jest.doMock('react-router-dom', () => sharedReactRouterDom);
        IsolatedReactAria = jest.requireActual('react-aria');
        ({ Link: IsolatedLink } = jest.requireActual('./Link'));
      });

      expect(IsolatedReactAria).not.toBe(ProviderReactAria);
      render(
        <IsolatedLink
          href="child"
          routerOptions={{
            replace: true,
            state: { source: `isolated-${provider}` },
          }}
        >
          Isolated child
        </IsolatedLink>,
        { wrapper: createRouterWrapper({ provider }) },
      );

      fireEvent.click(screen.getByRole('link', { name: 'Isolated child' }));
      expect(screen.getByRole('status')).toHaveTextContent(
        `/catalog/entity/docs/child:REPLACE:isolated-${provider}`,
      );
    },
  );

  it('navigates once when React Aria delegates navigation', () => {
    render(
      <TestRouter initialEntries={['/source']} future={routerFuture}>
        <BUIProvider>
          <Routes>
            <Route
              path="source"
              element={
                <Link
                  href="/destination"
                  routerOptions={{
                    state: { source: 'shared-react-aria' },
                  }}
                >
                  Destination
                </Link>
              }
            />
            <Route path="destination" element={<LocationStatus />} />
          </Routes>
          <HistoryBackButton />
        </BUIProvider>
      </TestRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Destination' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      '/destination:PUSH:shared-react-aria',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(
      screen.getByRole('link', { name: 'Destination' }),
    ).toBeInTheDocument();
  });
});

// eslint-disable-next-line no-script-url
const SCRIPT_HREF = 'javascript:alert(document.cookie)';
// Browsers strip the leading tab and run this exactly like the one above.
const DISGUISED_SCRIPT_HREF = '\tjavascript:alert(document.cookie)';

describe('Link', () => {
  it('renders an inert href for executable schemes, inside and outside a router', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <TestRouter initialEntries={['/catalog']}>
        <Link href={SCRIPT_HREF}>Routed</Link>
        <Link href={DISGUISED_SCRIPT_HREF}>Disguised</Link>
      </TestRouter>,
    );
    // BUI is a standalone design system, so it has to hold up with no router
    // at all — that path skips react-router's resolution entirely.
    render(<Link href={SCRIPT_HREF}>Bare</Link>);

    for (const name of ['Routed', 'Disguised', 'Bare']) {
      const link = await screen.findByRole('link', { name });
      expect(link).toHaveAttribute('href', 'about:blank');
    }

    // Nothing executable may survive anywhere in the rendered markup, not just
    // in the attribute we happened to assert on.
    expect(document.body.innerHTML).not.toContain('javascript:');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
