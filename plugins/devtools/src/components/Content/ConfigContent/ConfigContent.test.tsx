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
import { act, screen } from '@testing-library/react';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  AppTheme,
  AppThemeApi,
  appThemeApiRef,
} from '@backstage/core-plugin-api';
import { DevToolsApi, devToolsApiRef } from '../../../api';
import { ConfigContent } from './ConfigContent';

const RJV_DEFAULT_BG = 'rgba(0, 0, 0, 0)';
const CHALK_BG = 'rgb(21, 21, 21)';

function createMockDevToolsApi(): jest.Mocked<DevToolsApi> {
  return {
    getConfig: jest.fn().mockResolvedValue({
      config: {
        app: {
          title: 'Backstage',
        },
      },
    }),
    getExternalDependencies: jest.fn(),
    getInfo: jest.fn(),
    getScheduledTasksByPlugin: jest.fn(),
    triggerScheduledTask: jest.fn(),
    cancelScheduledTask: jest.fn(),
  };
}

function createMockAppThemeApi(options?: {
  activeThemeId?: string;
  themes?: Array<{ id: string; variant: 'light' | 'dark'; title: string }>;
}): AppThemeApi & { setActiveThemeId: (id?: string) => void } {
  const themes: AppTheme[] = (
    options?.themes ?? [
      { id: 'light', variant: 'light' as const, title: 'Light' },
      { id: 'dark', variant: 'dark' as const, title: 'Dark' },
    ]
  ).map(t => ({
    ...t,
    Provider: ({ children }: { children?: ReactNode }) => <>{children}</>,
  }));

  let activeId = options?.activeThemeId;
  const listeners = new Set<(value: string | undefined) => void>();

  return {
    getInstalledThemes: () => themes,
    getActiveThemeId: () => activeId,
    activeThemeId$: () =>
      ({
        subscribe: (
          observerOrNext:
            | ((value: string | undefined) => void)
            | { next?: (value: string | undefined) => void },
        ) => {
          const next =
            typeof observerOrNext === 'function'
              ? observerOrNext
              : (value: string | undefined) => observerOrNext.next?.(value);
          listeners.add(next);
          next(activeId);
          return {
            unsubscribe: () => {
              listeners.delete(next);
            },
          };
        },
      } as unknown as ReturnType<AppThemeApi['activeThemeId$']>),
    setActiveThemeId: (id?: string) => {
      activeId = id;
      listeners.forEach(listener => listener(id));
    },
  };
}

function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: jest.fn(
      (_event: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.add(listener);
      },
    ),
    removeEventListener: jest.fn(
      (_event: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.delete(listener);
      },
    ),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    dispatchEvent: jest.fn(),
  } as unknown as MediaQueryList;

  window.matchMedia = jest
    .fn()
    .mockImplementation(() => mediaQueryList) as typeof window.matchMedia;

  return {
    setMatches(nextMatches: boolean) {
      matches = nextMatches;
      const event = {
        matches: nextMatches,
        media: '(prefers-color-scheme: dark)',
      } as MediaQueryListEvent;
      listeners.forEach(listener => listener(event));
    },
  };
}

function getJsonViewerBackground(container: HTMLElement): string {
  const viewer = container.querySelector('.react-json-view');
  if (!viewer) {
    throw new Error('Could not find .react-json-view element');
  }
  return window.getComputedStyle(viewer).backgroundColor;
}

describe('ConfigContent', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    jest.restoreAllMocks();
  });

  it('uses explicit Light and Dark themes regardless of OS color scheme', async () => {
    mockMatchMedia(true);
    const devToolsApi = createMockDevToolsApi();
    const lightApi = createMockAppThemeApi({ activeThemeId: 'light' });

    const { container: lightContainer, unmount: unmountLight } =
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [devToolsApiRef, devToolsApi],
            [appThemeApiRef, lightApi],
          ]}
        >
          <ConfigContent />
        </TestApiProvider>,
      );

    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(lightContainer)).toBe(RJV_DEFAULT_BG);
    unmountLight();

    mockMatchMedia(false);
    const darkApi = createMockAppThemeApi({ activeThemeId: 'dark' });

    const { container: darkContainer } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [devToolsApiRef, devToolsApi],
          [appThemeApiRef, darkApi],
        ]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(darkContainer)).toBe(CHALK_BG);
  });

  it('uses dark theme in Auto mode when OS prefers dark and light theme when OS prefers light', async () => {
    mockMatchMedia(true);
    const devToolsApi = createMockDevToolsApi();
    const autoDarkApi = createMockAppThemeApi({ activeThemeId: undefined });

    const { container: darkAutoContainer, unmount: unmountAutoDark } =
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [devToolsApiRef, devToolsApi],
            [appThemeApiRef, autoDarkApi],
          ]}
        >
          <ConfigContent />
        </TestApiProvider>,
      );

    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(darkAutoContainer)).toBe(CHALK_BG);
    unmountAutoDark();

    mockMatchMedia(false);
    const autoLightApi = createMockAppThemeApi({ activeThemeId: undefined });

    const { container: lightAutoContainer } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [devToolsApiRef, devToolsApi],
          [appThemeApiRef, autoLightApi],
        ]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(lightAutoContainer)).toBe(RJV_DEFAULT_BG);
  });

  it('updates dynamically when OS color scheme preference changes in Auto mode', async () => {
    const mediaQuery = mockMatchMedia(true);
    const devToolsApi = createMockDevToolsApi();
    const appThemeApi = createMockAppThemeApi({ activeThemeId: undefined });

    const { container } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [devToolsApiRef, devToolsApi],
          [appThemeApiRef, appThemeApi],
        ]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(container)).toBe(CHALK_BG);

    await act(async () => {
      mediaQuery.setMatches(false);
    });
    expect(getJsonViewerBackground(container)).toBe(RJV_DEFAULT_BG);

    await act(async () => {
      mediaQuery.setMatches(true);
    });
    expect(getJsonViewerBackground(container)).toBe(CHALK_BG);
  });

  it('stays synchronized when switching between Auto, Light, and Dark preferences', async () => {
    const mediaQuery = mockMatchMedia(true);
    const devToolsApi = createMockDevToolsApi();
    const appThemeApi = createMockAppThemeApi({ activeThemeId: undefined });

    const { container } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [devToolsApiRef, devToolsApi],
          [appThemeApiRef, appThemeApi],
        ]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(container)).toBe(CHALK_BG);

    await act(async () => {
      appThemeApi.setActiveThemeId('light');
    });
    expect(getJsonViewerBackground(container)).toBe(RJV_DEFAULT_BG);

    await act(async () => {
      appThemeApi.setActiveThemeId('dark');
    });
    expect(getJsonViewerBackground(container)).toBe(CHALK_BG);

    await act(async () => {
      mediaQuery.setMatches(false);
      appThemeApi.setActiveThemeId(undefined);
    });
    expect(getJsonViewerBackground(container)).toBe(RJV_DEFAULT_BG);

    await act(async () => {
      mediaQuery.setMatches(true);
    });
    expect(getJsonViewerBackground(container)).toBe(CHALK_BG);
  });

  it('handles missing matchMedia, unknown activeThemeId, and light-only installed themes gracefully', async () => {
    const devToolsApi = createMockDevToolsApi();

    // Missing matchMedia
    // @ts-expect-error simulating environment without matchMedia
    window.matchMedia = undefined;
    const noMatchMediaApi = createMockAppThemeApi({ activeThemeId: undefined });

    const { container: noMatchMediaContainer, unmount: unmountNoMatchMedia } =
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [devToolsApiRef, devToolsApi],
            [appThemeApiRef, noMatchMediaApi],
          ]}
        >
          <ConfigContent />
        </TestApiProvider>,
      );
    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(noMatchMediaContainer)).toBe(RJV_DEFAULT_BG);
    unmountNoMatchMedia();

    // Unknown activeThemeId falls back to system preference
    mockMatchMedia(true);
    const unknownIdApi = createMockAppThemeApi({ activeThemeId: 'missing' });

    const { container: unknownIdContainer, unmount: unmountUnknownId } =
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [devToolsApiRef, devToolsApi],
            [appThemeApiRef, unknownIdApi],
          ]}
        >
          <ConfigContent />
        </TestApiProvider>,
      );
    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(unknownIdContainer)).toBe(CHALK_BG);
    unmountUnknownId();

    // Auto + OS dark when only a light theme is installed keeps rjv-default
    const lightOnlyApi = createMockAppThemeApi({
      activeThemeId: undefined,
      themes: [{ id: 'light', variant: 'light', title: 'Light' }],
    });

    const { container: lightOnlyContainer } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [devToolsApiRef, devToolsApi],
          [appThemeApiRef, lightOnlyApi],
        ]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );
    expect(await screen.findByText(/Backstage/)).toBeInTheDocument();
    expect(getJsonViewerBackground(lightOnlyContainer)).toBe(RJV_DEFAULT_BG);
  });
});
