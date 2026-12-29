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

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderTestApp } from '@backstage/frontend-test-utils';
import {
  PageBlueprint,
  SubPageBlueprint,
  BreadcrumbEntry,
  createFrontendPlugin,
  usePageTitle,
  useNestedPageTitle,
  useBreadcrumbEntries,
} from '@backstage/frontend-plugin-api';
import { ConfigReader } from '@backstage/config';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createVersionedContext,
  createVersionedValueMap,
  useVersionedContext,
} from '@backstage/version-bridge';
import { DefaultDocumentTitleApi } from '../apis/DefaultDocumentTitleApi';

const LegacyDepthContext = createVersionedContext<{ 1: number }>(
  'breadcrumbs-depth',
);

function ItemTitle(props: { name: string | undefined }) {
  usePageTitle(props.name);
  return null;
}

function ItemDetails() {
  const [name, setName] = useState<string | undefined>('first-item');
  const [shown, setShown] = useState(true);
  return (
    <>
      {shown && <ItemTitle name={name} />}
      <button type="button" onClick={() => setName('second-item')}>
        Rename
      </button>
      <button type="button" onClick={() => setName(undefined)}>
        Clear
      </button>
      <button type="button" onClick={() => setName('')}>
        Empty
      </button>
      <button type="button" onClick={() => setShown(s => !s)}>
        Toggle
      </button>
    </>
  );
}

const plugin = createFrontendPlugin({
  pluginId: 'things',
  title: 'Things',
  extensions: [
    PageBlueprint.make({ params: { path: '/things' } }),
    SubPageBlueprint.make({
      name: 'details',
      params: {
        path: 'details',
        title: 'Details',
        loader: async () => <ItemDetails />,
      },
    }),
    SubPageBlueprint.make({
      name: 'other',
      params: {
        path: 'other',
        title: 'Other',
        loader: async () => <div>Other content</div>,
      },
    }),
  ],
});

describe('DocumentTitleApi', () => {
  afterEach(() => {
    document.title = '';
  });

  it('formats segments using the template', () => {
    const api = new DefaultDocumentTitleApi({
      configApi: new ConfigReader({ app: { title: 'My Portal' } }),
      template: '{page} | {app}',
      separator: ' | ',
      order: 'innermost-first',
    });
    expect(api.format([])).toBe('My Portal');
    expect(api.format(['Catalog', 'Overview'])).toBe(
      'Overview | Catalog | My Portal',
    );

    const outermostFirst = new DefaultDocumentTitleApi({
      configApi: new ConfigReader({}),
      template: '{app}: {page}',
      separator: ' / ',
      order: 'outermost-first',
    });
    expect(outermostFirst.format(['Catalog', 'Overview'])).toBe(
      'Backstage: Catalog / Overview',
    );

    // Titles are inserted literally
    const literal = new DefaultDocumentTitleApi({
      configApi: new ConfigReader({ app: { title: 'Portal $$' } }),
      template: '{page} | {app}',
      separator: ' | ',
      order: 'innermost-first',
    });
    expect(literal.format(['Cost $&', 'About {app}'])).toBe(
      'About {app} | Cost $& | Portal $$',
    );
  });

  it('follows changes to the app title, and only writes changed titles', () => {
    let appTitle = 'First Portal';
    let onChange: () => void = () => {};
    const configApi = Object.assign(new ConfigReader({}), {
      getOptionalString: () => appTitle,
      subscribe(listener: () => void) {
        onChange = listener;
        return { unsubscribe: () => {} };
      },
    });
    const titleSetter = jest.spyOn(document, 'title', 'set');
    const api = new DefaultDocumentTitleApi({
      configApi,
      template: '{page} | {app}',
      separator: ' | ',
      order: 'innermost-first',
    });

    // Nothing is written until the first title is set
    appTitle = 'Second Portal';
    onChange();
    expect(titleSetter).not.toHaveBeenCalled();

    api.setTitle({ segments: ['Catalog'] });
    api.setTitle({ segments: ['Catalog'] });
    expect(titleSetter).toHaveBeenCalledTimes(1);
    expect(document.title).toBe('Catalog | Second Portal');

    onChange();
    expect(titleSetter).toHaveBeenCalledTimes(1);

    appTitle = 'Third Portal';
    onChange();
    expect(titleSetter).toHaveBeenCalledTimes(2);
    expect(document.title).toBe('Catalog | Third Portal');

    titleSetter.mockRestore();
  });

  it('sets the document title from pages and sub-pages, with custom titles replacing defaults', async () => {
    renderTestApp({
      features: [plugin],
      config: { app: { title: 'My Portal' } },
      initialRouteEntries: ['/things/details'],
    });

    const titleSetter = jest.spyOn(document, 'title', 'set');
    const rename = await screen.findByRole('button', { name: 'Rename' });
    await waitFor(() =>
      expect(document.title).toBe('first-item | Things | My Portal'),
    );
    // The title is written once the content has loaded, not for every
    // intermediate registration
    const writesAfterLoad = titleSetter.mock.calls.length;
    expect(new Set(titleSetter.mock.calls.map(([t]) => t)).size).toBe(
      writesAfterLoad,
    );

    await userEvent.click(rename);
    await waitFor(() =>
      expect(document.title).toBe('second-item | Things | My Portal'),
    );
    expect(titleSetter).toHaveBeenCalledTimes(writesAfterLoad + 1);

    // Re-rendering with an unchanged title writes nothing
    await userEvent.click(rename);
    expect(titleSetter).toHaveBeenCalledTimes(writesAfterLoad + 1);

    // Clearing the custom title, or removing the component that sets it,
    // brings back the default title of the same sub-page
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() =>
      expect(document.title).toBe('Details | Things | My Portal'),
    );
    await userEvent.click(rename);
    await waitFor(() =>
      expect(document.title).toBe('second-item | Things | My Portal'),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Empty' }));
    await waitFor(() =>
      expect(document.title).toBe('Details | Things | My Portal'),
    );
    await userEvent.click(rename);
    await waitFor(() =>
      expect(document.title).toBe('second-item | Things | My Portal'),
    );
    const toggle = screen.getByRole('button', { name: 'Toggle' });
    await userEvent.click(toggle);
    await waitFor(() =>
      expect(document.title).toBe('Details | Things | My Portal'),
    );
    await userEvent.click(toggle);
    await waitFor(() =>
      expect(document.title).toBe('second-item | Things | My Portal'),
    );
    const writesBeforeSwitch = titleSetter.mock.calls.length;

    await userEvent.click(screen.getByRole('tab', { name: 'Other' }));
    await screen.findByText('Other content');
    await waitFor(() =>
      expect(document.title).toBe('Other | Things | My Portal'),
    );
    expect(titleSetter).toHaveBeenCalledTimes(writesBeforeSwitch + 1);
    titleSetter.mockRestore();
  });

  it('lets a page with its own routing add segments below its own', async () => {
    function Breadcrumbs() {
      const { items } = useBreadcrumbEntries();
      return (
        <output>
          {items.map(item => `${item.label}@${item.depth}`).join(' / ')}
        </output>
      );
    }
    function Tab(props: { name: string }) {
      useNestedPageTitle(props.name);
      return null;
    }
    function Member() {
      useNestedPageTitle('alice');
      return null;
    }
    function Detail() {
      useNestedPageTitle(['Settings', 'Profile']);
      // Still replaces the segment of the page itself
      usePageTitle('Team Alpha');
      return null;
    }
    function InternalRouting() {
      const [view, setView] = useState<'tab' | 'detail' | 'none'>('tab');
      return (
        <>
          <button onClick={() => setView('detail')}>Detail</button>
          <button onClick={() => setView('none')}>None</button>
          {view === 'tab' && (
            <BreadcrumbEntry entry={{ label: 'Members', href: '/team/m' }}>
              <Tab name="Members" />
              <BreadcrumbEntry entry={{ label: 'alice', href: '/team/m/a' }}>
                <Member />
              </BreadcrumbEntry>
            </BreadcrumbEntry>
          )}
          {view === 'detail' && <Detail />}
          <Breadcrumbs />
        </>
      );
    }

    renderTestApp({
      config: { app: { title: 'My Portal' } },
      features: [
        createFrontendPlugin({
          pluginId: 'team',
          extensions: [
            PageBlueprint.make({
              params: {
                path: '/team',
                title: 'Team',
                noHeader: true,
                loader: async () => <InternalRouting />,
              },
            }),
          ],
        }),
      ],
      initialRouteEntries: ['/team'],
    });

    await waitFor(() =>
      expect(document.title).toBe('alice | Members | Team | My Portal'),
    );
    expect(screen.getByText('Members@0 / alice@1')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Detail' }));
    await waitFor(() =>
      expect(document.title).toBe(
        'Profile | Settings | Team Alpha | My Portal',
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'None' }));
    await waitFor(() => expect(document.title).toBe('Team | My Portal'));
  });

  it('removes the segments of a page and its nested views when they unmount or move', async () => {
    function NestedView(props: { label: string }) {
      useNestedPageTitle(props.label);
      return <div>{props.label} content</div>;
    }
    function Section(props: { name: string }) {
      const [inner, setInner] = useState(true);
      usePageTitle(`${props.name} item`);
      return (
        <>
          <button onClick={() => setInner(v => !v)}>Toggle inner</button>
          <BreadcrumbEntry entry={{ label: 'Tab', href: '/sections' }}>
            <NestedView label={`${props.name} tab`} />
            {inner && (
              <BreadcrumbEntry entry={{ label: 'Inner', href: '/sections' }}>
                <NestedView label={`${props.name} inner`} />
              </BreadcrumbEntry>
            )}
          </BreadcrumbEntry>
        </>
      );
    }

    renderTestApp({
      config: { app: { title: 'My Portal' } },
      features: [
        createFrontendPlugin({
          pluginId: 'sections',
          title: 'Sections',
          extensions: [
            PageBlueprint.make({ params: { path: '/sections' } }),
            SubPageBlueprint.make({
              name: 'a',
              params: {
                path: 'a',
                title: 'A',
                loader: async () => <Section name="A" />,
              },
            }),
            SubPageBlueprint.make({
              name: 'b',
              params: {
                path: 'b',
                title: 'B',
                loader: async () => <Section name="B" />,
              },
            }),
            SubPageBlueprint.make({
              name: 'c',
              params: {
                path: 'c',
                title: 'C',
                loader: async () => <div>C content</div>,
              },
            }),
          ],
        }),
      ],
      initialRouteEntries: ['/sections/a'],
    });

    await waitFor(() =>
      expect(document.title).toBe(
        'A inner | A tab | A item | Sections | My Portal',
      ),
    );

    // Unmounting the innermost view only removes its own segment
    await userEvent.click(screen.getByRole('button', { name: 'Toggle inner' }));
    await waitFor(() =>
      expect(document.title).toBe('A tab | A item | Sections | My Portal'),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Toggle inner' }));
    await waitFor(() =>
      expect(document.title).toBe(
        'A inner | A tab | A item | Sections | My Portal',
      ),
    );

    // The same components under another sub-page leave nothing behind
    await userEvent.click(screen.getByRole('tab', { name: 'B' }));
    await waitFor(() =>
      expect(document.title).toBe(
        'B inner | B tab | B item | Sections | My Portal',
      ),
    );

    // A sub-page without any brings back the defaults
    await userEvent.click(screen.getByRole('tab', { name: 'C' }));
    await screen.findByText('C content');
    await waitFor(() =>
      expect(document.title).toBe('C | Sections | My Portal'),
    );
  });

  it('keeps breadcrumbs registered by earlier plugin API versions', async () => {
    let registrations = 0;
    // Registers the way BreadcrumbEntry did in earlier versions of
    // @backstage/frontend-plugin-api, again whenever register changes
    function LegacyEntry(props: { children?: ReactNode }) {
      const ctx = useVersionedContext<{
        1: {
          register(entry: { label: string; href: string; depth: number }): {
            unregister(): void;
          };
        };
      }>('breadcrumbs-context');
      const register = ctx?.atVersion(1)?.register;
      const depth =
        useVersionedContext<{ 1: number }>('breadcrumbs-depth')?.atVersion(1) ??
        0;
      useEffect(() => {
        registrations += 1;
        const registration = register?.({
          label: 'Legacy',
          href: '/legacy/x',
          depth,
        });
        return () => registration?.unregister();
      }, [register, depth]);
      const depthValue = useMemo(
        () => createVersionedValueMap({ 1: depth + 1 }),
        [depth],
      );
      return (
        <LegacyDepthContext.Provider value={depthValue}>
          {props.children}
        </LegacyDepthContext.Provider>
      );
    }
    function Breadcrumbs() {
      const { items } = useBreadcrumbEntries();
      return (
        <output>
          {items.map(item => `${item.label}@${item.depth}`).join(' / ')}
        </output>
      );
    }

    renderTestApp({
      features: [
        createFrontendPlugin({
          pluginId: 'legacy',
          extensions: [
            PageBlueprint.make({
              params: {
                path: '/legacy',
                title: 'Legacy page',
                loader: async () => (
                  <>
                    <LegacyEntry>
                      <BreadcrumbEntry
                        entry={{ label: 'Child', href: '/legacy/x/y' }}
                      >
                        <Breadcrumbs />
                      </BreadcrumbEntry>
                    </LegacyEntry>
                  </>
                ),
              },
            }),
          ],
        }),
      ],
      initialRouteEntries: ['/legacy'],
    });

    // A current entry inside a legacy one stays below it
    expect(
      await screen.findByText('Legacy page@0 / Legacy@1 / Child@2'),
    ).toBeInTheDocument();
    // The registration must stay stable while the breadcrumbs change, or
    // earlier versions would register again on every change
    await new Promise(resolve => setTimeout(resolve, 100));
    expect(registrations).toBe(1);
  });

  it('does not render registering components again when the trail changes', async () => {
    let renders = 0;
    function StaticTitle() {
      renders += 1;
      usePageTitle('Static');
      return null;
    }
    function ChangingTitle() {
      const [name, setName] = useState('first');
      useNestedPageTitle(name);
      return <button onClick={() => setName('second')}>Change</button>;
    }

    renderTestApp({
      config: { app: { title: 'My Portal' } },
      features: [
        createFrontendPlugin({
          pluginId: 'renders',
          extensions: [
            PageBlueprint.make({
              params: {
                path: '/renders',
                title: 'Renders',
                loader: async () => (
                  <>
                    <StaticTitle />
                    <ChangingTitle />
                  </>
                ),
              },
            }),
          ],
        }),
      ],
      initialRouteEntries: ['/renders'],
    });

    await waitFor(() =>
      expect(document.title).toBe('first | Static | My Portal'),
    );
    const rendersBefore = renders;
    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    await waitFor(() =>
      expect(document.title).toBe('second | Static | My Portal'),
    );
    expect(renders).toBe(rendersBefore);
  });

  it('can be configured through extension config', async () => {
    renderTestApp({
      features: [plugin],
      config: {
        app: {
          title: 'My Portal',
          extensions: [
            {
              'api:app/document-title': {
                config: {
                  template: '{app} - {page}',
                  order: 'outermost-first',
                },
              },
            },
          ],
        },
      },
      initialRouteEntries: ['/things/other'],
    });

    await screen.findByText('Other content');
    await waitFor(() =>
      expect(document.title).toBe('My Portal - Things | Other'),
    );
  });
});
