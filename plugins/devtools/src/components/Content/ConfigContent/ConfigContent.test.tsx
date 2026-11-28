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

import { AppTheme, appThemeApiRef } from '@backstage/core-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { ConfigContent } from './ConfigContent';
import { useConfig } from '../../../hooks';

jest.mock('../../../hooks', () => ({
  useConfig: jest.fn(),
}));

const mockReactJson = jest.fn();
jest.mock('react-json-view', () => (props: { theme: string }) => {
  mockReactJson(props);
  return <div data-testid="react-json" data-theme={props.theme} />;
});

const mockUseConfig = useConfig as jest.MockedFunction<typeof useConfig>;

const installedThemes: AppTheme[] = [
  { id: 'light', title: 'Light', variant: 'light', Provider: () => null },
  { id: 'dark', title: 'Dark', variant: 'dark', Provider: () => null },
];

function createMockAppThemeApi(activeThemeId: string | undefined) {
  return {
    getInstalledThemes: () => installedThemes,
    activeThemeId$: () => ({
      subscribe: (observer: { next?: (v: string | undefined) => void }) => {
        observer.next?.(activeThemeId);
        return { unsubscribe: jest.fn(), closed: true };
      },
    }),
    getActiveThemeId: () => activeThemeId,
    setActiveThemeId: jest.fn(),
  };
}

describe('ConfigContent', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    mockReactJson.mockClear();
    mockUseConfig.mockReturnValue({
      loading: false,
      configInfo: { config: { app: { title: 'Test' } } },
    });
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('uses chalk theme when Auto theme resolves to dark via prefers-color-scheme', async () => {
    window.matchMedia = jest.fn().mockImplementation(query => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { getByTestId } = await renderInTestApp(
      <TestApiProvider
        apis={[[appThemeApiRef, createMockAppThemeApi(undefined)]]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(getByTestId('react-json')).toHaveAttribute('data-theme', 'chalk');
  });

  it('uses rjv-default theme when Auto theme resolves to light', async () => {
    window.matchMedia = jest.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { getByTestId } = await renderInTestApp(
      <TestApiProvider
        apis={[[appThemeApiRef, createMockAppThemeApi(undefined)]]}
      >
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(getByTestId('react-json')).toHaveAttribute(
      'data-theme',
      'rjv-default',
    );
  });

  it('uses chalk theme when dark theme is explicitly selected', async () => {
    window.matchMedia = jest.fn().mockImplementation(query => ({
      matches: false,
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    }));

    const { getByTestId } = await renderInTestApp(
      <TestApiProvider apis={[[appThemeApiRef, createMockAppThemeApi('dark')]]}>
        <ConfigContent />
      </TestApiProvider>,
    );

    expect(getByTestId('react-json')).toHaveAttribute('data-theme', 'chalk');
  });
});
