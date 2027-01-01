/*
 * Copyright 2024 The Backstage Authors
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
import { coreApis } from '@backstage/frontend-plugin-api';
import { createRouteRef } from '../routing';
import { PageBlueprint } from './PageBlueprint';
import { SubPageBlueprint } from './SubPageBlueprint';
import {
  createExtensionTester,
  mockApis,
  renderInTestApp,
  renderTestApp,
} from '@backstage/frontend-test-utils';
import {
  coreExtensionData,
  createExtensionBlueprint,
  createExtensionInput,
} from '../wiring';
import { createTranslationRef } from '../translation';
import { act, screen, waitFor } from '@testing-library/react';
import { ReactNode, useEffect, JSX } from 'react';
import { useRouteMatches } from '@internal/frontend';
import { useAppNode } from '../components/AppNodeProvider';
import { pluginWrapperApiRef } from '../apis/definitions/PluginWrapperApi';
import { analyticsApiRef } from '../apis/definitions/AnalyticsApi';
import { withLogCollector } from '@backstage/test-utils';
import { useAnalytics } from '../analytics';

describe('PageBlueprint', () => {
  const mockRouteRef = createRouteRef();

  it('uses available translations during loading unless a fallback title is configured', () => {
    const ref = createTranslationRef({
      id: 'page-title',
      messages: { title: 'Declared title' },
    });
    const t = jest.fn().mockReturnValue('Available title');
    const api = mockApis.translation.mock();
    api.getTranslation.mockReturnValue({ ready: false, t });
    const extension = PageBlueprint.make({
      params: {
        path: '/test',
        title: ref('title'),
        loader: async () => <div>Page</div>,
      },
    });
    const tester = createExtensionTester(extension, { apis: [api] });
    expect(tester.get(coreExtensionData.title)).toBe('Available title');
    expect(tester.get(coreExtensionData.titleTranslation)).toEqual(
      ref('title'),
    );
    expect(api.getTranslation).toHaveBeenCalledWith(ref);
    expect(t).toHaveBeenCalledWith('title');

    const configured = createExtensionTester(extension, {
      apis: [api],
      config: { title: 'Configured' },
    });
    expect(configured.get(coreExtensionData.title)).toBe('Configured');
    expect(
      configured.get(coreExtensionData.titleTranslation)
        ?.defaultLanguageOverride,
    ).toBe('Configured');
    expect(api.getTranslation).toHaveBeenCalledTimes(1);
    expect(() =>
      createExtensionTester(extension).get(coreExtensionData.title),
    ).toThrow(/Translation API \(core\.translation\)/);
    const subPage = SubPageBlueprint.make({
      name: 'child',
      params: {
        path: 'child',
        title: ref('title'),
        loader: async () => <div>Child</div>,
      },
    });
    expect(() =>
      createExtensionTester(Object.assign({ namespace: 'test' }, subPage)).get(
        coreExtensionData.title,
      ),
    ).toThrow(/Translation API \(core\.translation\)/);
  });

  it('keeps the shell visible while loading and applies the page lifecycle once', async () => {
    let finishLoading: (element: JSX.Element) => void;
    const loaded = new Promise<JSX.Element>(resolve => {
      finishLoading = resolve;
    });
    const page = PageBlueprint.make({
      name: 'lifecycle',
      params: { path: '/lifecycle', title: 'Lifecycle', loader: () => loaded },
    });
    const captureEvent = jest.fn();
    const RootWrapper = ({ children }: { children: ReactNode }) => (
      <>{children}</>
    );
    const Wrapper = ({ children }: { children: ReactNode }) => {
      const nodeId = useAppNode()?.spec.id;
      const analytics = useAnalytics();
      useEffect(() => {
        analytics.captureEvent('wrapper-mounted', nodeId ?? 'unknown');
      }, [analytics, nodeId]);
      return <section aria-label={`Wrapper for ${nodeId}`}>{children}</section>;
    };
    renderTestApp({
      extensions: [page],
      initialRouteEntries: ['/lifecycle'],
      apis: [
        [analyticsApiRef, { captureEvent }],
        [
          pluginWrapperApiRef,
          {
            getRootWrapper: () => RootWrapper,
            getPluginWrapper: () => Wrapper,
          },
        ],
      ],
    });

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Lifecycle' })).toBeVisible(),
    );
    expect(screen.queryByText('Loaded content')).not.toBeInTheDocument();
    await act(async () => finishLoading!(<p>Loaded content</p>));
    expect(await screen.findByText('Loaded content')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lifecycle' })).toBeVisible();
    expect(
      screen.getAllByRole('region', {
        name: 'Wrapper for page:test/lifecycle',
      }),
    ).toHaveLength(1);
    expect(
      captureEvent.mock.calls.filter(
        ([event]) =>
          event.action === 'wrapper-mounted' &&
          event.subject === 'page:test/lifecycle',
      ),
    ).toHaveLength(1);
  });

  it('keeps the shell visible when the page loader fails', async () => {
    const page = PageBlueprint.make({
      params: {
        path: '/failed',
        title: 'Failed page',
        loader: async () => {
          throw new Error('Page load failed');
        },
      },
    });
    await withLogCollector(['error'], async () => {
      renderTestApp({ extensions: [page], initialRouteEntries: ['/failed'] });
      expect(await screen.findByText('Page load failed')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Failed page' }),
      ).toBeVisible();
    });
  });

  it('should return an extension when calling make with sensible defaults', () => {
    const myPage = PageBlueprint.make({
      name: 'test-page',
      params: {
        loader: () => Promise.resolve(<div>Test</div>),
        path: '/test',
        routeRef: mockRouteRef,
      },
    });

    expect(myPage).toMatchInlineSnapshot(`
      {
        "$$type": "@backstage/ExtensionDefinition",
        "T": undefined,
        "attachTo": {
          "id": "app/routes",
          "input": "routes",
        },
        "configSchema": {
          "parse": [Function],
          "schema": [Function],
        },
        "disabled": false,
        "factory": [Function],
        "if": undefined,
        "inputs": {
          "pages": {
            "$$type": "@backstage/ExtensionInput",
            "config": {
              "internal": false,
              "optional": false,
              "singleton": false,
            },
            "context": {
              "input": "pages",
              "kind": "page",
              "name": "test-page",
            },
            "extensionData": [
              [Function],
              {
                "$$type": "@backstage/ExtensionDataRef",
                "config": {
                  "optional": true,
                },
                "id": "core.routing.ref",
                "optional": [Function],
                "toString": [Function],
              },
              [Function],
              {
                "$$type": "@backstage/ExtensionDataRef",
                "config": {
                  "optional": true,
                },
                "id": "core.title",
                "optional": [Function],
                "toString": [Function],
              },
              {
                "$$type": "@backstage/ExtensionDataRef",
                "config": {
                  "optional": true,
                },
                "id": "core.titleTranslation",
                "optional": [Function],
                "toString": [Function],
              },
              {
                "$$type": "@backstage/ExtensionDataRef",
                "config": {
                  "optional": true,
                },
                "id": "core.icon",
                "optional": [Function],
                "toString": [Function],
              },
            ],
            "replaces": undefined,
            "withContext": [Function],
          },
        },
        "kind": "page",
        "name": "test-page",
        "output": [
          [Function],
          [Function],
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "core.routing.ref",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "core.title",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "core.titleTranslation",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "core.icon",
            "optional": [Function],
            "toString": [Function],
          },
        ],
        "override": [Function],
        "toString": [Function],
        "version": "v2",
      }
    `);
  });

  it('should output a routeRef with the input routeRef', async () => {
    const myPage = PageBlueprint.make({
      name: 'test-page',
      params: {
        loader: () => Promise.resolve(<div data-testid="test">Test</div>),
        path: '/test',
        routeRef: mockRouteRef,
      },
    });

    const tester = createExtensionTester(myPage);

    // TODO(blam): test for the routePath output doesn't work, due to the way the test harness works
    // expect(tester.data(coreExtensionData.routePath)).toBe('/test');

    expect(tester.get(coreExtensionData.routeRef)).toBe(mockRouteRef);

    const { getByTestId } = renderInTestApp(tester.reactElement());

    await waitFor(() => expect(getByTestId('test')).toBeInTheDocument());
  });

  it('should allow defining additional inputs to the extension', async () => {
    const myPage = PageBlueprint.makeWithOverrides({
      name: 'test-page',
      inputs: {
        cards: createExtensionInput([coreExtensionData.reactElement], {
          optional: false,
          singleton: false,
        }),
      },
      factory(originalFactory, { inputs }) {
        return originalFactory({
          loader: async () => (
            <div data-testid="test">
              {inputs.cards.map(c => c.get(coreExtensionData.reactElement))}
            </div>
          ),
          path: '/test',
          routeRef: mockRouteRef,
        });
      },
    });

    const CardBlueprint = createExtensionBlueprint({
      kind: 'card',
      attachTo: { id: 'page:test-page', input: 'cards' },
      output: [coreExtensionData.reactElement],
      factory() {
        return [
          coreExtensionData.reactElement(
            <div data-testid="card">I'm a lovely card</div>,
          ),
        ];
      },
    });

    const tester = createExtensionTester(myPage).add(
      CardBlueprint.make({ name: 'card', params: {} }),
    );

    const { getByTestId, getByText } = renderInTestApp(tester.reactElement());

    await waitFor(() => expect(getByTestId('card')).toBeInTheDocument());
    await waitFor(() =>
      expect(getByText("I'm a lovely card")).toBeInTheDocument(),
    );
  });

  it('should produce a correct extension tree snapshot with child extensions', () => {
    const myPage = PageBlueprint.makeWithOverrides({
      name: 'test-page',
      inputs: {
        cards: createExtensionInput([coreExtensionData.reactElement], {
          optional: false,
          singleton: false,
        }),
      },
      factory(originalFactory, { inputs }) {
        return originalFactory({
          loader: async () => (
            <div>
              {inputs.cards.map(c => c.get(coreExtensionData.reactElement))}
            </div>
          ),
          path: '/test',
          routeRef: mockRouteRef,
        });
      },
    });

    const CardBlueprint = createExtensionBlueprint({
      kind: 'card',
      attachTo: { id: 'page:test-page', input: 'cards' },
      output: [coreExtensionData.reactElement],
      factory() {
        return [coreExtensionData.reactElement(<div>I'm a lovely card</div>)];
      },
    });

    const tester = createExtensionTester(myPage).add(
      CardBlueprint.make({ name: 'card', params: {} }),
    );

    expect(tester.snapshot()).toMatchInlineSnapshot(`
      {
        "children": {
          "cards": [
            {
              "id": "card:card",
              "outputs": [
                "core.reactElement",
              ],
            },
          ],
        },
        "id": "page:test-page",
        "outputs": [
          "core.reactElement",
          "core.routing.path",
          "core.routing.ref",
        ],
      }
    `);
  });

  it('should compose SubPageBlueprint pages into tabs', async () => {
    const parentPage = PageBlueprint.make({
      params: {
        path: '/tools',
        title: 'Tools',
      },
    });

    const overviewSubPage = SubPageBlueprint.make({
      name: 'overview',
      params: {
        path: 'overview',
        title: 'Overview',
        loader: async () => <div data-testid="overview">Overview</div>,
      },
    });

    const settingsSubPage = SubPageBlueprint.make({
      name: 'settings',
      params: {
        path: 'settings',
        title: 'Settings',
        loader: async () => <div data-testid="settings">Settings</div>,
      },
    });

    renderTestApp({
      extensions: [parentPage, overviewSubPage, settingsSubPage],
      initialRouteEntries: ['/tools/overview'],
    });

    await waitFor(() =>
      expect(screen.getByTestId('overview')).toBeInTheDocument(),
    );
    expect(screen.getByRole('tab', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Settings' })).toBeInTheDocument();
  });

  it('should render the loader content as the index tab next to attached sub-pages', async () => {
    const parentPage = PageBlueprint.make({
      params: {
        path: '/combined',
        title: 'Combined',
        loader: async () => <div data-testid="index-content">Index</div>,
      },
    });

    const firstSubPage = SubPageBlueprint.make({
      name: 'first',
      params: {
        path: 'first',
        title: 'First',
        loader: async () => <div data-testid="first">First</div>,
      },
    });

    const secondSubPage = SubPageBlueprint.make({
      name: 'second',
      params: {
        path: 'second',
        title: 'Second',
        loader: async () => <div data-testid="second">Second</div>,
      },
    });

    const { apis } = renderTestApp({
      extensions: [parentPage, firstSubPage, secondSubPage],
      initialRouteEntries: ['/combined'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;

    // The page's own content shows at the index route, which is no longer
    // handed over to the first sub-page
    expect(await screen.findByTestId('index-content')).toBeInTheDocument();
    expect(appHistory.getSnapshot().location.pathname).toBe('/combined');

    // The loader content takes the first tab, ahead of the sub-pages
    expect(screen.getByRole('tab', { name: 'Combined' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'First' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Second' })).toBeInTheDocument();

    // Selecting a sub-page renders it instead, keeping the shell and its tabs
    await act(async () => {
      appHistory.navigate('/combined/second');
    });
    expect(await screen.findByTestId('second')).toBeInTheDocument();
    expect(screen.queryByTestId('index-content')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Combined' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'First' })).toBeInTheDocument();

    // Returning to the index tab shows the page's own content again
    await act(async () => {
      appHistory.navigate('/combined');
    });
    expect(await screen.findByTestId('index-content')).toBeInTheDocument();
    expect(screen.queryByTestId('second')).not.toBeInTheDocument();
    expect(appHistory.getSnapshot().location.pathname).toBe('/combined');
  });

  it('keeps query and hash while moving between the index and sub-pages of a loader page', async () => {
    const parentPage = PageBlueprint.make({
      params: {
        path: '/history',
        title: 'History',
        loader: async () => <div data-testid="index">Index</div>,
      },
    });

    const firstSubPage = SubPageBlueprint.make({
      name: 'first',
      params: {
        path: 'first',
        title: 'First',
        loader: async () => <div data-testid="first">First</div>,
      },
    });

    const { apis } = renderTestApp({
      extensions: [parentPage, firstSubPage],
      initialRouteEntries: ['/before', '/history?mode=test#section'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;

    // The page's own content shows at the index with query and hash intact
    expect(await screen.findByTestId('index')).toBeInTheDocument();
    expect(appHistory.getSnapshot().location).toMatchObject({
      pathname: '/history',
      search: '?mode=test',
      hash: '#section',
    });

    await act(async () => {
      appHistory.navigate('/history/first?tab=2#frag');
    });
    expect(await screen.findByTestId('first')).toBeInTheDocument();
    expect(screen.queryByTestId('index')).not.toBeInTheDocument();

    // History navigation returns to the page's own content and its query/hash
    await act(async () => {
      appHistory.navigate(-1);
    });
    expect(await screen.findByTestId('index')).toBeInTheDocument();
    expect(appHistory.getSnapshot().location).toMatchObject({
      pathname: '/history',
      search: '?mode=test',
      hash: '#section',
    });
  });

  it('deep-links to a sub-page of a loader page and supports parameterized parent paths', async () => {
    const parentPage = PageBlueprint.make({
      params: {
        path: '/deep/:team',
        title: 'Deep',
        loader: async () => <div data-testid="deep-index">Deep index</div>,
      },
    });

    const notesSubPage = SubPageBlueprint.make({
      name: 'notes',
      params: {
        path: 'notes',
        title: 'Notes',
        loader: async () => <div data-testid="notes">Notes</div>,
      },
    });

    renderTestApp({
      extensions: [parentPage, notesSubPage],
      initialRouteEntries: ['/deep/acme/notes'],
    });

    expect(await screen.findByTestId('notes')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Deep' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Notes' })).toBeInTheDocument();

    // The index tab navigates back to the resolved parent path
    await act(async () => {
      screen.getByRole('tab', { name: 'Deep' }).click();
    });
    expect(await screen.findByTestId('deep-index')).toBeInTheDocument();
    expect(screen.queryByTestId('notes')).not.toBeInTheDocument();
  });

  it('uses the translated page title for the index tab of a loader page', async () => {
    const ref = createTranslationRef({
      id: 'combined-page-title',
      messages: { title: 'Translated Title' },
    });
    const parentPage = PageBlueprint.make({
      params: {
        path: '/translated',
        title: ref('title'),
        loader: async () => <div data-testid="t-index">Index</div>,
      },
    });

    const subPage = SubPageBlueprint.make({
      name: 'sub',
      params: {
        path: 'sub',
        title: 'Sub',
        loader: async () => <div data-testid="t-sub">Sub</div>,
      },
    });

    renderTestApp({
      extensions: [parentPage, subPage],
      initialRouteEntries: ['/translated'],
    });

    expect(await screen.findByTestId('t-index')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Translated Title' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: 'Translated Title' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sub' })).toBeInTheDocument();
  });

  it('renders no tab bar for a loader page without attached sub-pages', async () => {
    const plainPage = PageBlueprint.make({
      name: 'plain-loader',
      params: {
        path: '/plain-loader',
        title: 'Plain Loader',
        loader: async () => <div data-testid="plain-loader">Content</div>,
      },
    });

    renderTestApp({
      extensions: [plainPage],
      initialRouteEntries: ['/plain-loader'],
    });

    expect(await screen.findByTestId('plain-loader')).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('should support SubPageBlueprint pages input', async () => {
    const parentPage = PageBlueprint.make({
      params: {
        path: '/devtools',
        title: 'DevTools',
      },
    });

    const infoSubPage = SubPageBlueprint.make({
      name: 'info',
      params: {
        path: 'info',
        title: 'Info',
        loader: async () => <div data-testid="info-page">Info</div>,
      },
    });

    renderTestApp({
      extensions: [parentPage, infoSubPage],
      initialRouteEntries: ['/devtools/info'],
    });

    await waitFor(() =>
      expect(screen.getByTestId('info-page')).toBeInTheDocument(),
    );
  });

  it('should mount the first sub-page, and any router it declares, at the sub-page mount in an isolated render', async () => {
    const SubPageRouter = ({ children }: { children?: ReactNode }) => (
      <div
        data-testid="sub-page-router"
        data-mount={useRouteMatches().at(-1)?.basePath}
      >
        {children}
      </div>
    );
    const FirstSubPage = () => (
      <div
        data-testid="first-page"
        data-mount={useRouteMatches().at(-1)?.basePath}
      />
    );
    const parentPage = PageBlueprint.make({
      name: 'isolated',
      params: { path: '/isolated', title: 'Isolated' },
    });
    const firstSubPage = SubPageBlueprint.make({
      name: 'first',
      attachTo: { id: 'page:isolated', input: 'pages' },
      params: {
        path: 'first',
        title: 'First',
        loader: async () => (
          <SubPageRouter>
            <FirstSubPage />
          </SubPageRouter>
        ),
      },
    });
    const tester = createExtensionTester(parentPage).add(firstSubPage);

    renderInTestApp(tester.reactElement(), {
      mountPath: '/isolated',
      initialRouteEntries: ['/isolated'],
    });

    // The isolated extension tree uses the app's matcher and index redirect,
    // so the child adapter receives the same mount as it does in production.
    expect(await screen.findByTestId('first-page')).toHaveAttribute(
      'data-mount',
      '/isolated/first',
    );
    expect(screen.getByTestId('sub-page-router')).toHaveAttribute(
      'data-mount',
      '/isolated/first',
    );
  });

  it.each([
    { mountPath: undefined, basePath: '' },
    { mountPath: '/teams/:team/tools', basePath: '/teams/acme/tools' },
  ])(
    'matches isolated sub-pages at $mountPath and redirects their index',
    async ({ mountPath, basePath }) => {
      const Child = ({ name }: { name: string }) => (
        <p>
          {name} at {useRouteMatches().at(-1)?.basePath}
        </p>
      );
      const parent = PageBlueprint.make({
        name: 'isolated-routing',
        params: { path: '/production-path', title: 'Isolated routing' },
      });
      const tester = createExtensionTester(parent);
      for (const name of ['first', 'second']) {
        tester.add(
          SubPageBlueprint.make({
            name,
            attachTo: { id: 'page:isolated-routing', input: 'pages' },
            params: {
              path: name,
              title: name,
              loader: async () => <Child name={name} />,
            },
          }),
        );
      }
      const { apis } = renderInTestApp(tester.reactElement(), {
        mountPath,
        initialRouteEntries: [`${basePath}/second`],
      });
      const appHistory = apis.get(coreApis.appHistory)!;
      expect(
        await screen.findByText(`second at ${basePath}/second`),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(`first at ${basePath}/first`),
      ).not.toBeInTheDocument();
      await act(async () =>
        appHistory.navigate(`${basePath}/?mode=test#section`),
      );
      expect(
        await screen.findByText(`first at ${basePath}/first`),
      ).toBeInTheDocument();
      expect(appHistory.getSnapshot().location).toMatchObject({
        pathname: `${basePath}/first`,
        search: '?mode=test',
        hash: '#section',
      });
      await act(async () => appHistory.navigate(-1));
      expect(
        await screen.findByText(`second at ${basePath}/second`),
      ).toBeInTheDocument();
      await act(async () => appHistory.navigate(`${basePath}/missing`));
      expect(
        screen.queryByText(`first at ${basePath}/first`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(`second at ${basePath}/second`),
      ).not.toBeInTheDocument();
    },
  );

  it('should render only the selected sub-page, with framework breadcrumbs outside whatever it declares', async () => {
    // A deliberately non-routing stand-in for an adapter, declared the way a
    // real one is. It has no way to choose between sub-pages and does not need
    // one: selection was made by top-level route matching long before the
    // content, let alone this, was rendered.
    const RecordingRouter = ({ children }: { children?: ReactNode }) => (
      <div data-testid="recording-router">{children}</div>
    );

    const parentPage = PageBlueprint.make({
      params: { path: '/recorded', title: 'Recorded' },
    });
    const overviewSubPage = SubPageBlueprint.make({
      name: 'overview',
      params: {
        path: 'overview',
        title: 'Overview',
        loader: async () => <div data-testid="overview">Overview</div>,
      },
    });
    const settingsSubPage = SubPageBlueprint.make({
      name: 'settings',
      params: {
        path: 'settings',
        title: 'Settings',
        loader: async () => (
          <RecordingRouter>
            <div data-testid="settings">Settings</div>
          </RecordingRouter>
        ),
      },
    });

    renderTestApp({
      extensions: [parentPage, overviewSubPage, settingsSubPage],
      initialRouteEntries: ['/recorded/settings'],
    });

    expect(await screen.findByTestId('settings')).toBeInTheDocument();
    expect(screen.getByTestId('recording-router')).toContainElement(
      screen.getByTestId('settings'),
    );
    expect(screen.queryByTestId('overview')).not.toBeInTheDocument();

    // Breadcrumb registration stays framework-side, above the content and so
    // above anything the content declares: the page and sub-page crumbs are
    // there whether or not the sub-page brought a router with it.
    // Awaited rather than read synchronously: breadcrumb entries register from
    // an effect, and the header renders no nav at all until the first one
    // arrives, so the content being on screen does not mean the nav is yet.
    const breadcrumbs = await screen.findByRole('navigation', {
      name: 'Breadcrumbs',
    });
    expect(breadcrumbs).toHaveTextContent('Recorded');
    expect(breadcrumbs).toHaveTextContent('Settings');
  });

  it('should keep the page shell mounted while the sub-page changes', async () => {
    // The shell is framework-owned, so it is the shell's own DOM that has to
    // survive a tab change. Element identity rather than a mount count,
    // because the `<Suspense>` above the page makes the initial mount count 2
    // and so turns any counter into a measure of suspension as well.
    const parentPage = PageBlueprint.make({
      params: { path: '/kept', title: 'Kept' },
    });
    const overviewSubPage = SubPageBlueprint.make({
      name: 'overview',
      params: {
        path: 'overview',
        title: 'Overview',
        loader: async () => <div data-testid="overview">Overview</div>,
      },
    });
    const settingsSubPage = SubPageBlueprint.make({
      name: 'settings',
      params: {
        path: 'settings',
        title: 'Settings',
        loader: async () => <div data-testid="settings">Settings</div>,
      },
    });

    const { apis } = renderTestApp({
      extensions: [parentPage, overviewSubPage, settingsSubPage],
      initialRouteEntries: ['/kept/overview'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;

    expect(await screen.findByTestId('overview')).toBeInTheDocument();
    const tabList = screen.getByRole('tablist');
    const overviewTab = screen.getByRole('tab', { name: 'Overview' });

    await act(async () => {
      appHistory.navigate('/kept/settings');
    });

    expect(await screen.findByTestId('settings')).toBeInTheDocument();
    expect(screen.queryByTestId('overview')).not.toBeInTheDocument();
    expect(screen.getByRole('tablist')).toBe(tabList);
    expect(screen.getByRole('tab', { name: 'Overview' })).toBe(overviewTab);
    expect(screen.getByRole('tab', { name: 'Settings' })).toBeInTheDocument();
  });

  it('should redirect to the first subpage on the parent index route, and leave a page without sub-pages alone', async () => {
    const parentPage = PageBlueprint.make({
      params: {
        path: '/mixed/:id',
        title: 'Mixed',
      },
    });

    const inputSubPage = SubPageBlueprint.make({
      name: 'input',
      params: {
        path: 'input',
        title: 'Input',
        loader: async () => <div data-testid="input-page">Input</div>,
      },
    });

    // A page with no sub-pages at all: its own root must stay put, and so must
    // any deeper path it owns.
    const plainPage = PageBlueprint.make({
      name: 'plain',
      params: {
        path: '/plain',
        title: 'Plain',
        loader: async () => <div data-testid="plain-page">Plain</div>,
      },
    });

    const { apis } = renderTestApp({
      extensions: [parentPage, inputSubPage, plainPage],
      initialRouteEntries: ['/before', '/mixed/value?tab=1#here'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;

    expect(await screen.findByTestId('input-page')).toBeInTheDocument();
    // The URL says which tab is showing, and the query and fragment survive.
    expect(appHistory.getSnapshot().location.pathname).toBe(
      '/mixed/value/input',
    );
    expect(appHistory.getSnapshot().location.search).toBe('?tab=1');
    expect(appHistory.getSnapshot().location.hash).toBe('#here');

    await act(async () => {
      appHistory.navigate(-1);
    });
    expect(appHistory.getSnapshot().location.pathname).toBe('/before');

    await act(async () => {
      appHistory.navigate('/plain');
    });
    expect(await screen.findByTestId('plain-page')).toBeInTheDocument();
    expect(appHistory.getSnapshot().location.pathname).toBe('/plain');

    await act(async () => {
      appHistory.navigate('/plain/deeper');
    });
    expect(await screen.findByTestId('plain-page')).toBeInTheDocument();
    expect(appHistory.getSnapshot().location.pathname).toBe('/plain/deeper');
  });
});
