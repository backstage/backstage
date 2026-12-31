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
import { act, screen, within } from '@testing-library/react';
import { CustomHomepageGrid } from './CustomHomepageGrid';
import {
  renderInTestApp,
  mockApis,
  TestApiProvider,
} from '@backstage/test-utils';
import { homePlugin } from '../../plugin';
import {
  createComponentExtension,
  StorageApi,
  storageApiRef,
} from '@backstage/core-plugin-api';
import userEvent from '@testing-library/user-event';
import { ComponentProps } from 'react';

const ComponentA = homePlugin.provide(
  createComponentExtension({
    name: 'A',
    component: {
      sync: () => <div>A</div>,
    },
  }),
);

const ComponentB = homePlugin.provide(
  createComponentExtension({
    name: 'B',
    component: {
      sync: () => <div>B</div>,
    },
  }),
);

const ComponentC = homePlugin.provide(
  createComponentExtension({
    name: 'C',
    component: {
      sync: () => <div>C</div>,
    },
  }),
);

const defaultConfig: ComponentProps<typeof CustomHomepageGrid>['config'] = [
  {
    component: 'A',
    x: 0,
    y: 0,
    width: 10,
    height: 10,
  },
  {
    component: 'B',
    x: 10,
    y: 0,
    width: 10,
    height: 10,
  },
  {
    component: 'C',
    x: 0,
    y: 10,
    width: 20,
    height: 10,
  },
];

const twoWidgetConfig: ComponentProps<typeof CustomHomepageGrid>['config'] = [
  { component: 'A', x: 0, y: 0, width: 10, height: 10 },
  { component: 'B', x: 10, y: 0, width: 10, height: 10 },
];

describe('CustomHomepageGrid', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('should show the widgets after the storage has loaded', async () => {
    const storage = mockApis.storage();
    const loadingStorage: StorageApi = {
      forBucket: () => loadingStorage,
      snapshot: key => ({ key, presence: 'unknown' }),
      observe$: key => storage.observe$(key),
      set: (key, value) => storage.set(key, value),
      remove: key => storage.remove(key),
    };

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, loadingStorage]]}>
        <CustomHomepageGrid config={defaultConfig}>
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );
    expect(screen.queryByText('A')).not.toBeInTheDocument();

    await act(() => storage.remove('home'));

    expect(await screen.findByText('A')).toBeInTheDocument();
  });

  it('should save edits', async () => {
    const mockStorage = mockApis.storage();

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockStorage]]}>
        <CustomHomepageGrid config={defaultConfig}>
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();

    const editButton = screen.getByRole('button', { name: 'Edit' });
    await userEvent.click(editButton);
    expect(editButton).not.toBeVisible();

    await userEvent.click(
      screen.getAllByRole('button', { name: 'Delete widget' })[0],
    );

    const saveButton = screen.getByRole('button', { name: 'Save' });
    await userEvent.click(saveButton);
    expect(saveButton).not.toBeVisible();

    expect(screen.queryByText('A')).not.toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();

    expect(
      mockStorage.forBucket('home.customHomepage').snapshot('home'),
    ).toEqual({
      key: 'home',
      presence: 'present',
      value: expect.any(String),
    });
  });

  it('should resize widgets with the keyboard', async () => {
    const mockStorage = mockApis.storage();
    const layout = { i: 'A', x: 0, y: 0, w: 10, h: 10, minW: 6 };
    await mockStorage.forBucket('home.customHomepage').set(
      'home',
      JSON.stringify({
        version: 1,
        pages: { default: [{ id: 'A', layout, settings: {} }] },
      }),
    );

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockStorage]]}>
        <CustomHomepageGrid>
          <ComponentA />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    act(() => screen.getByRole('slider').focus());
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    const { value } = mockStorage
      .forBucket('home.customHomepage')
      .snapshot<string>('home');
    expect(JSON.parse(value!).pages.default[0].layout).toMatchObject({
      h: 11,
      minW: 6,
    });
  });

  it('should keep widgets apart on narrow screens when overlap is allowed', async () => {
    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockApis.storage()]]}>
        <CustomHomepageGrid
          allowOverlap
          config={[
            { component: <ComponentA />, x: 0, y: 0, width: 6, height: 4 },
            { component: <ComponentB />, x: 6, y: 0, width: 6, height: 4 },
            { component: <ComponentC />, x: 0, y: 20, width: 6, height: 4 },
          ]}
        >
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );
    const getPositions = () =>
      ['A', 'B', 'C'].map(
        text =>
          screen.getByText(text).closest<HTMLElement>('.react-grid-item')!.style
            .transform,
      );

    const positions = [
      'translate(10px,10px)',
      'translate(10px,290px)',
      'translate(10px,1410px)',
    ];
    expect(getPositions()).toEqual(positions);

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(getPositions()).toEqual(positions);
  });

  it('should keep the order of the widgets on narrow screens', async () => {
    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockApis.storage()]]}>
        <CustomHomepageGrid
          config={[
            { component: <ComponentA />, x: 0, y: 2, width: 6, height: 4 },
            { component: <ComponentB />, x: 6, y: 0, width: 6, height: 4 },
          ]}
        >
          <ComponentA />
          <ComponentB />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    const [a, b] = ['A', 'B'].map(
      text =>
        screen.getByText(text).closest<HTMLElement>('.react-grid-item')!.style
          .transform,
    );
    expect(a).toBe('translate(10px,10px)');
    expect(b).toBe('translate(10px,290px)');
  });

  it('should cancel edits', async () => {
    const mockStorage = mockApis.storage();

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockStorage]]}>
        <CustomHomepageGrid config={defaultConfig}>
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const widgets = screen.getAllByRole('button', { name: 'Delete widget' });

    for (const widget of widgets) {
      await userEvent.click(widget);
    }

    expect(screen.queryByText('A')).not.toBeInTheDocument();
    expect(screen.queryByText('B')).not.toBeInTheDocument();
    expect(screen.queryByText('C')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();

    expect(
      mockStorage.forBucket('home.customHomepage').snapshot('home'),
    ).toEqual(
      expect.objectContaining({ presence: 'absent', value: undefined }),
    );
  });

  it('should list all widgets and allows adding duplicates when preventDuplicateWidgets is false', async () => {
    const mockStorage = mockApis.storage();

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockStorage]]}>
        <CustomHomepageGrid
          config={defaultConfig}
          preventDuplicateWidgets={false}
        >
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add widget' }));

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', {
        name: 'Add new widget to dashboard',
      }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('A')).toBeInTheDocument();
    expect(within(dialog).getByText('B')).toBeInTheDocument();
    expect(within(dialog).getByText('C')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByText('A'));
    expect(screen.getAllByText('A')).toHaveLength(2);
  });

  it('should only list available widgets not already on the grid when preventDuplicateWidgets is true', async () => {
    const mockStorage = mockApis.storage();

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockStorage]]}>
        <CustomHomepageGrid config={twoWidgetConfig} preventDuplicateWidgets>
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add widget' }));

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', {
        name: 'Add new widget to dashboard',
      }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('C')).toBeInTheDocument();
    expect(within(dialog).queryByText('A')).not.toBeInTheDocument();
    expect(within(dialog).queryByText('B')).not.toBeInTheDocument();

    await userEvent.click(within(dialog).getByText('C'));

    await userEvent.click(
      await screen.findByRole('button', { name: 'Add widget' }),
    );

    expect(
      await screen.findByText(
        'All available widgets have been added to the dashboard.',
      ),
    ).toBeInTheDocument();
  });

  it('should show empty state when preventDuplicateWidgets is true and all widgets are on grid', async () => {
    const mockStorage = mockApis.storage();

    await renderInTestApp(
      <TestApiProvider apis={[[storageApiRef, mockStorage]]}>
        <CustomHomepageGrid config={defaultConfig} preventDuplicateWidgets>
          <ComponentA />
          <ComponentB />
          <ComponentC />
        </CustomHomepageGrid>
      </TestApiProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add widget' }));

    expect(
      screen.getByText(
        'All available widgets have been added to the dashboard.',
      ),
    ).toBeInTheDocument();
  });
});
