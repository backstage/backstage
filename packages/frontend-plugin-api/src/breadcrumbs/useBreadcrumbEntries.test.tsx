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

import { render, screen, act } from '@testing-library/react';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  createVersionedContext,
  createVersionedValueMap,
} from '@backstage/version-bridge';
import {
  BreadcrumbEntry,
  LegacyBreadcrumbEntry,
  useBreadcrumbEntries,
} from './useBreadcrumbEntries';

type Crumb = { label: string; href: string };
type TestRecord = { nesting: number; crumb?: Crumb };

const PageTrailBreadcrumbsContext = createVersionedContext<{
  1: { items: Array<Crumb & { depth: number }> };
}>('page-trail-breadcrumbs');

const PageTrailContext = createVersionedContext<{
  1: {
    register(entry: TestRecord): {
      update(contribution: { crumb?: Crumb }): void;
      unregister(): void;
    };
  };
}>('page-trail-context');

// Minimal copy of the page trail registry from @backstage/plugin-app, which
// orders entries by nesting. Keep in sync with
// plugins/app/src/extensions/pageTrailRegistry.tsx.
function TestBreadcrumbsProvider(props: { children: ReactNode }) {
  const [records, setRecords] = useState<TestRecord[]>([]);

  const register = useCallback((entry: TestRecord) => {
    const record = { ...entry };
    setRecords(prev => [...prev, record]);
    return {
      update(contribution: { crumb?: Crumb }) {
        record.crumb = contribution.crumb;
        setRecords(prev => [...prev]);
      },
      unregister() {
        setRecords(prev => prev.filter(r => r !== record));
      },
    };
  }, []);

  const breadcrumbs = useMemo(
    () => ({
      items: [...records]
        .sort((a, b) => a.nesting - b.nesting)
        .flatMap(({ crumb }, depth) => (crumb ? [{ ...crumb, depth }] : [])),
    }),
    [records],
  );

  const value = useMemo(
    () => createVersionedValueMap({ 1: { register } }),
    [register],
  );
  const breadcrumbsValue = useMemo(
    () => createVersionedValueMap({ 1: breadcrumbs }),
    [breadcrumbs],
  );

  return (
    <PageTrailContext.Provider value={value}>
      <PageTrailBreadcrumbsContext.Provider value={breadcrumbsValue}>
        {props.children}
      </PageTrailBreadcrumbsContext.Provider>
    </PageTrailContext.Provider>
  );
}

const LegacyBreadcrumbsContext = createVersionedContext<{
  1: {
    breadcrumbs: { items: Array<Crumb & { depth: number }> };
    register(entry: Crumb & { depth: number }): {
      update(label: string, href: string): void;
      unregister(): void;
    };
  };
}>('breadcrumbs-context');

// The breadcrumbs registry of earlier versions of @backstage/plugin-app
function LegacyBreadcrumbsProvider(props: { children: ReactNode }) {
  const [entries, setEntries] = useState<Array<Crumb & { depth: number }>>([]);
  const register = useCallback((entry: Crumb & { depth: number }) => {
    const record = { ...entry };
    setEntries(prev => [...prev, record].sort((a, b) => a.depth - b.depth));
    return {
      update(label: string, href: string) {
        record.label = label;
        record.href = href;
        setEntries(prev => [...prev]);
      },
      unregister() {
        setEntries(prev => prev.filter(e => e !== record));
      },
    };
  }, []);
  const value = useMemo(
    () =>
      createVersionedValueMap({
        1: { breadcrumbs: { items: entries }, register },
      }),
    [entries, register],
  );
  return (
    <LegacyBreadcrumbsContext.Provider value={value}>
      {props.children}
    </LegacyBreadcrumbsContext.Provider>
  );
}

function BreadcrumbDisplay() {
  const { items: entries } = useBreadcrumbEntries();
  return (
    <ul data-testid="breadcrumbs">
      {entries.map((e, i) => (
        <li key={i}>
          {e.label}
          {e.href && ` (${e.href})`}
        </li>
      ))}
    </ul>
  );
}

describe('useBreadcrumbEntries', () => {
  it('should return empty items when no breadcrumbs are registered', () => {
    render(
      <TestBreadcrumbsProvider>
        <BreadcrumbDisplay />
      </TestBreadcrumbsProvider>,
    );

    expect(screen.getByTestId('breadcrumbs').children).toHaveLength(0);
  });

  it('should register a breadcrumb entry and display it', () => {
    render(
      <TestBreadcrumbsProvider>
        <BreadcrumbEntry entry={{ label: 'Home', href: '/home' }}>
          <BreadcrumbDisplay />
        </BreadcrumbEntry>
      </TestBreadcrumbsProvider>,
    );

    expect(screen.getByText('Home (/home)')).toBeInTheDocument();
  });

  it('should register multiple breadcrumbs in component tree order', () => {
    render(
      <TestBreadcrumbsProvider>
        <BreadcrumbEntry entry={{ label: 'Home', href: '/home' }}>
          <BreadcrumbEntry
            entry={{ label: 'Settings', href: '/home/settings' }}
          >
            <BreadcrumbDisplay />
          </BreadcrumbEntry>
        </BreadcrumbEntry>
      </TestBreadcrumbsProvider>,
    );

    const items = screen.getByTestId('breadcrumbs').querySelectorAll('li');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Home (/home)');
    expect(items[1]).toHaveTextContent('Settings (/home/settings)');
  });

  it('should remove a breadcrumb when the component unmounts', () => {
    function Toggle() {
      const [showChild, setShowChild] = useState(true);
      return (
        <BreadcrumbEntry entry={{ label: 'Home', href: '/home' }}>
          {showChild && (
            <BreadcrumbEntry entry={{ label: 'Settings', href: '/settings' }}>
              <div />
            </BreadcrumbEntry>
          )}
          <BreadcrumbDisplay />
          <button onClick={() => setShowChild(false)}>remove</button>
        </BreadcrumbEntry>
      );
    }

    render(
      <TestBreadcrumbsProvider>
        <Toggle />
      </TestBreadcrumbsProvider>,
    );

    expect(
      screen.getByTestId('breadcrumbs').querySelectorAll('li'),
    ).toHaveLength(2);

    act(() => {
      screen.getByText('remove').click();
    });

    const items = screen.getByTestId('breadcrumbs').querySelectorAll('li');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Home (/home)');
  });

  it('should update a breadcrumb label in place without removing it', () => {
    function DynamicBreadcrumb() {
      const [label, setLabel] = useState('Draft');
      return (
        <BreadcrumbEntry entry={{ label, href: '/doc' }}>
          <BreadcrumbDisplay />
          <button onClick={() => setLabel('Published')}>publish</button>
        </BreadcrumbEntry>
      );
    }

    render(
      <TestBreadcrumbsProvider>
        <DynamicBreadcrumb />
      </TestBreadcrumbsProvider>,
    );

    expect(screen.getByText('Draft (/doc)')).toBeInTheDocument();

    act(() => {
      screen.getByText('publish').click();
    });

    const items = screen.getByTestId('breadcrumbs').querySelectorAll('li');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Published (/doc)');
  });

  it('should fall back to the breadcrumbs registry of earlier app versions', () => {
    render(
      <LegacyBreadcrumbsProvider>
        <BreadcrumbEntry entry={{ label: 'Home', href: '/home' }}>
          <BreadcrumbEntry
            entry={{ label: 'Settings', href: '/home/settings' }}
          >
            <BreadcrumbDisplay />
          </BreadcrumbEntry>
        </BreadcrumbEntry>
      </LegacyBreadcrumbsProvider>,
    );

    const items = screen.getByTestId('breadcrumbs').querySelectorAll('li');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Home (/home)');
    expect(items[1]).toHaveTextContent('Settings (/home/settings)');
  });

  it('should keep the depth order of earlier app versions for framework entries', () => {
    // As rendered for a sub-page by a page blueprint, below the page's own
    // entry and above entries from the sub-page content
    render(
      <LegacyBreadcrumbsProvider>
        <BreadcrumbEntry entry={{ label: 'Page', href: '/page' }}>
          <LegacyBreadcrumbEntry entry={{ label: 'Sub', href: '/page/sub' }}>
            <BreadcrumbEntry entry={{ label: 'Item', href: '/page/sub/1' }}>
              <BreadcrumbDisplay />
            </BreadcrumbEntry>
          </LegacyBreadcrumbEntry>
        </BreadcrumbEntry>
      </LegacyBreadcrumbsProvider>,
    );

    const items = screen.getByTestId('breadcrumbs').querySelectorAll('li');
    expect(Array.from(items, item => item.textContent)).toEqual([
      'Page (/page)',
      'Sub (/page/sub)',
      'Item (/page/sub/1)',
    ]);
  });

  it('should return empty items outside of a provider', () => {
    render(<BreadcrumbDisplay />);

    expect(screen.getByTestId('breadcrumbs').children).toHaveLength(0);
  });
});
