/*
 * Copyright 2023 The Backstage Authors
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
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { MyGroupsPicker } from './MyGroupsPicker';
import {
  renderInTestApp,
  TestApiProvider,
  mockApis,
} from '@backstage/test-utils';
import {
  catalogApiRef,
  entityPresentationApiRef,
} from '@backstage/plugin-catalog-react';
import { Entity } from '@backstage/catalog-model';
import {
  ErrorApi,
  errorApiRef,
  identityApiRef,
} from '@backstage/core-plugin-api';
import userEvent from '@testing-library/user-event';
import { ScaffolderRJSFFieldProps as FieldProps } from '@backstage/plugin-scaffolder-react';
import { useScaffolderTheme } from '@backstage/plugin-scaffolder-react/alpha';
import { DefaultEntityPresentationApi } from '@backstage/plugin-catalog';
import { ComponentType, PropsWithChildren, ReactNode, useState } from 'react';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { scaffolderTranslationRef } from '../../../translation';

jest.mock('@backstage/plugin-scaffolder-react/alpha', () => ({
  ...jest.requireActual('@backstage/plugin-scaffolder-react/alpha'),
  useScaffolderTheme: jest.fn(() => 'mui'),
}));

const mockIdentityApi = mockApis.identity({
  userEntityRef: 'user:default/bob',
});

describe('<MyGroupsPicker />', () => {
  let entities: Entity[];
  const onChange = jest.fn();
  const schema = {};
  const required = false;

  const catalogApi = catalogApiMock.mock({
    streamEntities: jest.fn(async function* () {
      yield entities;
    }),
  });

  const mockErrorApi: jest.Mocked<ErrorApi> = {
    post: jest.fn(),
    error$: jest.fn(),
  };

  beforeEach(() => {
    entities = [
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group1' },
        spec: { members: ['Bob'] },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group2' },
        spec: { members: ['Bob'] },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group3' },
        spec: { members: ['Alice'] },
      },
    ];

    onChange.mockClear();
    catalogApi.streamEntities.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should only return the groups a user is part of and not the groups a user is not part of', async () => {
    const userGroups = entities.filter(
      entity =>
        entity.spec &&
        Array.isArray(entity.spec.members) &&
        entity.spec.members.includes('Bob'),
    );

    catalogApi.streamEntities.mockImplementation(async function* () {
      yield userGroups;
    });

    const props = {
      onChange,
      schema,
      required,
      uiSchema: {},
    } as unknown as FieldProps<string>;

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [identityApiRef, mockIdentityApi],
          [catalogApiRef, catalogApi],
          [errorApiRef, mockErrorApi],
          [
            entityPresentationApiRef,
            DefaultEntityPresentationApi.create({ catalogApi }),
          ],
        ]}
      >
        <MyGroupsPicker {...props} />
      </TestApiProvider>,
    );

    await waitFor(() =>
      expect(catalogApi.streamEntities).toHaveBeenCalledTimes(1),
    );

    expect(catalogApi.streamEntities).toHaveBeenCalledWith({
      query: {},
      filter: {
        kind: 'Group',
        'relations.hasMember': ['user:default/bob'],
      },
    });
  });

  it('should display the groups a user is part of and not display the groups a user is not part of', async () => {
    const userGroups = entities.filter(
      entity =>
        entity.spec &&
        Array.isArray(entity.spec.members) &&
        entity.spec.members.includes('Bob'),
    );

    catalogApi.streamEntities.mockImplementation(async function* () {
      yield userGroups;
    });

    const props = {
      onChange,
      schema,
      required,
      uiSchema: {},
    } as unknown as FieldProps<string>;

    const { queryByText, getByRole } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [identityApiRef, mockIdentityApi],
          [catalogApiRef, catalogApi],
          [errorApiRef, mockErrorApi],
          [
            entityPresentationApiRef,
            DefaultEntityPresentationApi.create({ catalogApi }),
          ],
        ]}
      >
        <MyGroupsPicker {...props} />
      </TestApiProvider>,
    );

    await waitFor(() =>
      expect(catalogApi.streamEntities).toHaveBeenCalledTimes(1),
    );

    // Simulate user input
    const inputField = getByRole('combobox');
    await userEvent.click(inputField);
    await userEvent.type(inputField, 'group');

    // Wait for the dropdown elements to appear
    await waitFor(() => {
      const group1Element = queryByText('group1');
      const group2Element = queryByText('group2');
      expect(group1Element).toBeInTheDocument();
      expect(group2Element).toBeInTheDocument();
    });

    // Assert that 'group3' is not rendered in the component
    expect(queryByText('group3')).not.toBeInTheDocument();
  });

  it('should call the onChange handler with the correct entityRef and use a nice display name', async () => {
    const userGroups = [
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group1', title: 'My First Group' },
        spec: { members: ['Bob'] },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group2', title: 'My Second Group' },
        spec: { members: ['Bob'] },
      },
    ];

    catalogApi.streamEntities.mockImplementation(async function* () {
      yield userGroups;
    });

    const props = {
      onChange,
      schema,
      required,
      uiSchema: {},
    } as unknown as FieldProps<string>;

    const { getByRole } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [identityApiRef, mockIdentityApi],
          [catalogApiRef, catalogApi],
          [errorApiRef, mockErrorApi],
          [
            entityPresentationApiRef,
            DefaultEntityPresentationApi.create({ catalogApi }),
          ],
        ]}
      >
        <MyGroupsPicker {...props} />
      </TestApiProvider>,
    );

    await waitFor(() =>
      expect(catalogApi.streamEntities).toHaveBeenCalledTimes(1),
    );

    const inputField = getByRole('combobox');
    await userEvent.click(inputField);
    await userEvent.type(inputField, 'group');

    await waitFor(() => {
      expect(
        getByRole('option', { name: 'My First Group' }),
      ).toBeInTheDocument();
    });

    const option = getByRole('option', { name: 'My First Group' });
    await userEvent.click(option);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('group:default/group1');
    });
  });

  it('should use the pre-existed formdata value if set with the form', async () => {
    const userGroups = [
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group1', title: 'My First Group' },
        spec: { members: ['Bob'] },
      },
      {
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Group',
        metadata: { name: 'group2', title: 'My Second Group' },
        spec: { members: ['Bob'] },
      },
    ];

    catalogApi.streamEntities.mockImplementation(async function* () {
      yield userGroups;
    });

    const props = {
      onChange,
      schema,
      required,
      uiSchema: {},
      formData: 'group:default/group1',
    } as unknown as FieldProps<string>;

    const { getByRole } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [identityApiRef, mockIdentityApi],
          [catalogApiRef, catalogApi],
          [errorApiRef, mockErrorApi],
          [
            entityPresentationApiRef,
            DefaultEntityPresentationApi.create({ catalogApi }),
          ],
        ]}
      >
        <MyGroupsPicker {...props} />
      </TestApiProvider>,
    );

    await waitFor(() =>
      expect(catalogApi.streamEntities).toHaveBeenCalledTimes(1),
    );

    const inputField = getByRole('combobox');
    const inputFieldValue = inputField?.querySelector('input')?.value;

    expect(inputFieldValue).toEqual(userGroups[0].metadata.title);
  });

  describe('BUI theme', () => {
    const groupRef = 'group:default/group1';

    async function renderPicker(initialGroup = groupRef) {
      const Picker = () => {
        const [formData, setFormData] = useState(initialGroup);
        const props = {
          formData,
          onChange: (value: string) => {
            onChange(value);
            setFormData(value);
          },
          required: false,
          schema,
          uiSchema: {},
        } as unknown as FieldProps<string>;
        return (
          <>
            <MyGroupsPicker {...props} />
            <button type="button">Next field</button>
          </>
        );
      };

      await renderInTestApp(
        <TestApiProvider
          apis={[
            [identityApiRef, mockIdentityApi],
            [catalogApiRef, catalogApi],
            [errorApiRef, mockErrorApi],
            [
              entityPresentationApiRef,
              DefaultEntityPresentationApi.create({ catalogApi }),
            ],
          ]}
        >
          <Picker />
        </TestApiProvider>,
      );
    }

    beforeEach(() => {
      jest.mocked(useScaffolderTheme).mockReturnValue('bui');
      catalogApi.streamEntities.mockImplementation(
        async function* streamGroups() {
          yield entities;
        },
      );
    });

    afterEach(() => {
      jest.mocked(useScaffolderTheme).mockReturnValue('mui');
    });

    it('restores the selected group after unmatched typing and lets it be cleared', async () => {
      await renderPicker();

      const input = await screen.findByDisplayValue('group1');
      const nextField = screen.getByRole('button', { name: 'Next field' });
      await userEvent.clear(input);
      await userEvent.type(input, 'unmatched');
      await userEvent.click(nextField);

      expect(input).toHaveValue('group1');
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.click(input);
      await userEvent.click(
        await screen.findByRole('option', { name: 'group2' }),
      );
      expect(input).toHaveValue('group2');
      expect(onChange).toHaveBeenCalledWith('group:default/group2');
      onChange.mockClear();

      await userEvent.clear(input);
      await userEvent.click(nextField);

      expect(input).toHaveValue('');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('');
    });

    it('cancels clearing with Escape and commits clearing with Tab', async () => {
      await renderPicker();

      const input = await screen.findByDisplayValue('group1');
      const nextField = screen.getByRole('button', { name: 'Next field' });
      await userEvent.clear(input);
      await userEvent.keyboard('{Escape}');
      await userEvent.tab();

      expect(nextField).toHaveFocus();
      expect(input).toHaveValue('group1');
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.clear(input);
      await userEvent.tab();

      expect(nextField).toHaveFocus();
      expect(input).toHaveValue('');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('');
    });

    it('restores the label when reselecting the already-selected group after clearing', async () => {
      await renderPicker();

      const input = await screen.findByDisplayValue('group1');
      const nextField = screen.getByRole('button', { name: 'Next field' });

      await userEvent.clear(input);
      await userEvent.click(
        await screen.findByRole('option', { name: 'group1' }),
      );
      await userEvent.tab();

      expect(nextField).toHaveFocus();
      expect(input).toHaveValue('group1');
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.click(input);
      await userEvent.clear(input);
      await screen.findByRole('option', { name: 'group1' });
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await userEvent.tab();

      expect(nextField).toHaveFocus();
      expect(input).toHaveValue('group1');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('commits the highlighted group on Tab from an empty input', async () => {
      await renderPicker('');

      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await screen.findByRole('option', { name: 'group1' });
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.tab();

      expect(screen.getByRole('button', { name: 'Next field' })).toHaveFocus();
      expect(input).toHaveValue('group1');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(groupRef);
    });

    it('keeps a saved group outside the options unless explicitly cleared', async () => {
      const savedGroup = 'group:default/other';
      await renderPicker(savedGroup);

      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await screen.findByRole('option', { name: 'group1' });
      await userEvent.tab();

      expect(input).toHaveValue(savedGroup);
      expect(onChange).not.toHaveBeenCalled();

      await userEvent.clear(input);
      await userEvent.tab();
      expect(input).toHaveValue('');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('');
    });

    it('preserves the preselected group when focus leaves before groups load', async () => {
      let finishLoading!: () => void;
      const loading = new Promise<void>(resolve => {
        finishLoading = resolve;
      });
      catalogApi.streamEntities.mockImplementationOnce(
        async function* streamGroupsAfterLoading() {
          await loading;
          yield entities;
        },
      );

      await renderPicker();

      const input = screen.getByRole('combobox');
      const nextField = screen.getByRole('button', { name: 'Next field' });
      expect(input).toHaveValue(groupRef);
      await userEvent.click(input);
      await userEvent.click(nextField);

      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue(groupRef);

      finishLoading();
      expect(await screen.findByDisplayValue('group1')).toBe(input);
    });
  });

  describe('MyGroupsPicker description', () => {
    const description = {
      fromSchema: 'MyGroupsPicker description from schema',
      fromUiSchema: 'MyGroupsPicker description from uiSchema',
    } as { fromSchema: string; fromUiSchema: string; default?: string };

    let Wrapper: ComponentType<PropsWithChildren<{}>>;

    beforeEach(() => {
      Wrapper = ({ children }: { children?: ReactNode }) => {
        const { t } = useTranslationRef(scaffolderTranslationRef);
        description.default = t('fields.myGroupsPicker.description');
        return (
          <TestApiProvider
            apis={[
              [identityApiRef, mockIdentityApi],
              [catalogApiRef, catalogApi],
              [errorApiRef, mockErrorApi],
              [
                entityPresentationApiRef,
                DefaultEntityPresentationApi.create({ catalogApi }),
              ],
            ]}
          >
            {children}
          </TestApiProvider>
        );
      };
    });
    it('presents default description', async () => {
      const props = {
        onChange,
        schema,
        required: true,
        uiSchema: {},
        formData: 'group:default/group1',
      } as unknown as FieldProps<string>;

      const { getByText, queryByText } = await renderInTestApp(
        <Wrapper>
          <MyGroupsPicker {...props} />
        </Wrapper>,
      );
      expect(getByText(description.default!)).toBeInTheDocument();
      expect(queryByText(description.fromSchema)).toBe(null);
      expect(queryByText(description.fromUiSchema)).toBe(null);
    });

    it('presents schema description', async () => {
      const props = {
        onChange,
        schema: {
          ...schema,
          description: description.fromSchema,
        },
        required: true,
        uiSchema: {},
        formData: 'group:default/group1',
      } as unknown as FieldProps<string>;

      const { getByText, queryByText } = await renderInTestApp(
        <Wrapper>
          <MyGroupsPicker {...props} />
        </Wrapper>,
      );
      expect(queryByText(description.default!)).toBe(null);
      expect(getByText(description.fromSchema)).toBeInTheDocument();
      expect(queryByText(description.fromUiSchema)).toBe(null);
    });

    it('presents uiSchema description', async () => {
      const props = {
        onChange,
        schema: {
          ...schema,
          description: description.fromSchema,
        },
        required: true,
        uiSchema: {
          'ui:description': description.fromUiSchema,
        },
        formData: 'group:default/group1',
      } as unknown as FieldProps<string>;

      const { getByText, queryByText } = await renderInTestApp(
        <Wrapper>
          <MyGroupsPicker {...props} />
        </Wrapper>,
      );
      expect(queryByText(description.default!)).toBe(null);
      expect(queryByText(description.fromSchema)).toBe(null);
      expect(getByText(description.fromUiSchema)).toBeInTheDocument();
    });
  });
});
