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

import { Entity } from '@backstage/catalog-model';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { catalogApiRef } from '../../api';
import { catalogApiMock } from '../../testUtils';
import {
  EntitySelectionPicker,
  EntitySelectionPickerProps,
} from './EntitySelectionPicker';

const entities: Entity[] = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { name: 'alice', title: 'Alice' },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'User',
    metadata: { name: 'bob', title: 'Bob' },
  },
];

async function renderPicker(
  props: Partial<EntitySelectionPickerProps> & { initial?: string[] },
) {
  const onChange = jest.fn();
  function Harness() {
    const [value, setValue] = useState<string[]>(props.initial ?? []);
    return (
      <EntitySelectionPicker
        label="Owners"
        catalogFilter={{ kind: 'User' }}
        {...props}
        value={value}
        onChange={next => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }
  await renderInTestApp(
    <TestApiProvider apis={[[catalogApiRef, catalogApiMock({ entities })]]}>
      <Harness />
    </TestApiProvider>,
  );
  return { onChange };
}

describe('EntitySelectionPicker', () => {
  it('picks a single entity from the popover, and removes it again', async () => {
    const { onChange } = await renderPicker({});
    expect(screen.getByText('None selected')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit Owners' }));
    await userEvent.click(await screen.findByRole('row', { name: /Bob/ }));
    expect(onChange).toHaveBeenLastCalledWith(['user:default/bob']);
    // Picking a single entity closes the popover
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove user:default/bob' }),
    );
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('matches refs regardless of case, and keeps the current pick', async () => {
    const { onChange } = await renderPicker({ initial: ['User:default/Bob'] });

    await userEvent.click(screen.getByRole('button', { name: 'Edit Owners' }));
    const bob = await screen.findByRole('row', { name: /Bob/ });
    expect(bob).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(bob);
    expect(onChange).not.toHaveBeenCalled();

    // Another pick replaces it
    await userEvent.click(screen.getByRole('row', { name: /Alice/ }));
    expect(onChange).toHaveBeenLastCalledWith(['user:default/alice']);
  });

  it('keeps earlier selections when picking several entities', async () => {
    const { onChange } = await renderPicker({
      selectionMode: 'multiple',
      initial: ['user:default/someone-else'],
    });

    await userEvent.click(screen.getByRole('button', { name: 'Edit Owners' }));
    await userEvent.click(await screen.findByRole('row', { name: /Alice/ }));
    expect(onChange).toHaveBeenLastCalledWith([
      'user:default/someone-else',
      'user:default/alice',
    ]);
    // The popover stays open for more picks
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
