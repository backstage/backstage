/*
 * Copyright 2022 The Backstage Authors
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

import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { DefaultSettingsPage } from './DefaultSettingsPage';
import { UserSettingsTab } from '../UserSettingsTab';
import { useOutlet } from 'react-router-dom';
import { SettingsLayout } from '../SettingsLayout';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useOutlet: jest.fn().mockReturnValue(undefined),
}));

const catalogApi = catalogApiMock();
const mountedRoutes = { '/catalog/:namespace/:kind/:name': entityRouteRef };

describe('<DefaultSettingsPage />', () => {
  beforeEach(() => {
    (useOutlet as jest.Mock).mockReset();
  });

  it('should render the settings page with 3 tabs', async () => {
    const { container } = await renderInTestApp(
      <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
        <DefaultSettingsPage />
      </TestApiProvider>,
      { mountedRoutes },
    );

    const tabs = container.querySelectorAll('[class*=MuiTabs-root] a');
    expect(tabs).toHaveLength(3);
  });

  it('should render the settings page with 4 tabs when extra tabs are provided via UserSettingsTab', async () => {
    const advancedTabRoute = (
      <UserSettingsTab path="/advanced" title="Advanced">
        <div>Advanced settings</div>
      </UserSettingsTab>
    );
    const { container } = await renderInTestApp(
      <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
        <DefaultSettingsPage tabs={[advancedTabRoute]} />
      </TestApiProvider>,
      { mountedRoutes },
    );

    const tabs = container.querySelectorAll('[class*=MuiTabs-root] a');
    expect(tabs).toHaveLength(4);
    expect(tabs[3].textContent).toEqual('Advanced');
  });

  it('should render the settings page with 4 tabs when extra tabs are provided via SettingsLayout.Route', async () => {
    const advancedTabRoute = (
      <SettingsLayout.Route path="/advanced" title="Advanced">
        <div>Advanced settings</div>
      </SettingsLayout.Route>
    );
    const { container } = await renderInTestApp(
      <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
        <DefaultSettingsPage tabs={[advancedTabRoute]} />
      </TestApiProvider>,
      { mountedRoutes },
    );

    const tabs = container.querySelectorAll('[class*=MuiTabs-root] a');
    expect(tabs).toHaveLength(4);
    expect(tabs[3].textContent).toEqual('Advanced');
  });
});
