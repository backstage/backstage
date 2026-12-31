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

import { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { FilterPredicate } from '@backstage/filter-predicates';
import { BUIProvider } from '@backstage/ui';
import { FilterFieldDefinition } from '../../core';
import { FilterPredicateEditorMode } from '../types';
import { FilterPredicateEditor } from './FilterPredicateEditor';

const fields: FilterFieldDefinition[] = [
  {
    path: 'kind',
    label: 'Kind',
    type: 'enum',
    group: 'Entity',
    values: [{ value: 'Component' }, { value: 'API' }, { value: 'System' }],
  },
  {
    path: 'spec.type',
    label: 'Type',
    type: 'string',
    group: 'Spec',
    values: [{ value: 'a' }, { value: 'b' }, { value: 'c' }],
    allowCustomValues: true,
  },
  {
    path: 'spec.lifecycle',
    label: 'Lifecycle',
    type: 'string',
    group: 'Spec',
  },
  {
    path: 'relations',
    label: 'Relations',
    type: 'object-array',
    group: 'Entity',
    itemFields: [{ path: 'type', label: 'Relation type', type: 'string' }],
  },
];

function Harness(props: {
  initial?: FilterPredicate;
  onChange?: (value: FilterPredicate | undefined) => void;
  mode?: FilterPredicateEditorMode;
  maxDepth?: number;
  applyMode?: 'instant' | 'manual';
}) {
  const [value, setValue] = useState(props.initial);
  return (
    <BUIProvider>
      <FilterPredicateEditor
        label="Filters"
        fields={fields}
        value={value}
        defaultMode={props.mode}
        maxDepth={props.maxDepth}
        applyMode={props.applyMode}
        onChange={next => {
          setValue(next);
          props.onChange?.(next);
        }}
      />
    </BUIProvider>
  );
}

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    // Landmark and page-level rules don't apply to a component on its own.
    rules: {
      region: { enabled: false },
      // jsdom can't compute colours.
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations.map(v => `${v.id}: ${v.help}`)).toEqual([]);
}

async function pick(
  user: ReturnType<typeof userEvent.setup>,
  scope: HTMLElement,
  name: string,
  option: string,
) {
  const trigger =
    within(scope).queryByRole('combobox', { name }) ??
    within(scope).getByRole('button', { name: new RegExp(name) });
  await user.click(trigger);
  if (trigger.getAttribute('role') === 'combobox') {
    // Comboboxes open on typing or the down arrow, not on focus.
    await user.keyboard('{ArrowDown}');
  }
  await user.click(await screen.findByRole('option', { name: option }));
}

// Presses Tab until the element named by `query` has focus, as a keyboard
// user would, and fails if it's never reached.
async function tabTo(
  user: ReturnType<typeof userEvent.setup>,
  query: () => HTMLElement,
) {
  for (let i = 0; i < 60; i++) {
    if (document.activeElement === query()) {
      return;
    }
    await user.tab();
  }
  expect(query()).toHaveFocus();
}

// These tests drive the editor through user-event, which is slow on CI.
jest.setTimeout(30_000);

describe('FilterPredicateEditor', () => {
  it('adds, edits and removes filters as chips', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);

    // Add a filter by keyboard alone. The mode menu comes first.
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard('Kin');
    await user.keyboard('{ArrowDown}{Enter}');

    // The new filter's editor opens.
    const dialog = await screen.findByRole('dialog', { name: 'Edit filter' });
    await pick(user, dialog, 'Value', 'API');
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'API' });
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    const chips = screen.getByRole('grid', { name: 'Filters' });
    expect(
      within(chips).getByRole('row', { name: /Kind is API/ }),
    ).toBeTruthy();

    // Delete removes the chip and moves focus to "+ Filter".
    act(() =>
      within(chips)
        .getByRole('row', { name: /Kind is API/ })
        .focus(),
    );
    await user.keyboard('{Delete}');
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    expect(screen.queryByRole('grid', { name: 'Filters' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus();
  });

  it('counts conditions that chips cannot show, and opens the builder for them', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const { container } = render(
      <Harness
        onChange={onChange}
        initial={{
          $all: [
            { kind: 'Component' },
            {
              $any: [{ 'spec.type': 'a' }, { 'spec.lifecycle': 'production' }],
            },
          ],
        }}
      />,
    );
    expect(
      within(screen.getByRole('grid', { name: 'Filters' })).getByRole('row', {
        name: /Kind is Component/,
      }),
    ).toBeTruthy();
    await expectNoAxeViolations(container);

    await user.click(
      screen.getByRole('button', { name: '+1 advanced condition' }),
    );
    expect(
      screen.getByRole('group', { name: 'Any of the following' }),
    ).toBeTruthy();
    await expectNoAxeViolations(container);

    // Switch views from the mode menu.
    await user.click(
      screen.getByRole('button', { name: 'Editor view: Advanced' }),
    );
    await user.click(
      await screen.findByRole('option', { name: 'Edit as JSON' }),
    );
    // Focus returns to the menu button once the menu has closed.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Editor view: JSON' }),
      ).toHaveFocus(),
    );
    expect(screen.queryByRole('listbox')).toBeNull();

    // "Clear all" works in every view, then moves focus to the text box.
    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Filters as JSON' }),
      ).toHaveFocus(),
    );
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
  });

  it('builds a nested filter in the builder', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Harness mode="advanced" onChange={onChange} maxDepth={2} />);

    const root = screen.getByRole('group', { name: 'All of the following' });
    await pick(user, root, 'Match', 'any');
    await user.click(
      within(root).getByRole('button', { name: 'Add condition' }),
    );
    // A new condition shows no error until the user moves on from it, and
    // moving on to Clear all doesn't count, so one press removes it.
    let first = screen.getByRole('group', { name: 'Condition 1' });
    // The operator only appears once a field is picked.
    expect(
      within(first).queryByRole('button', { name: /Operator/ }),
    ).toBeNull();
    await user.click(within(first).getByRole('button', { name: /Field/ }));
    await user.keyboard('{Escape}');
    expect(first).not.toHaveAccessibleDescription();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByRole('group', { name: 'Condition 1' })).toBeNull();

    await user.click(
      within(root).getByRole('button', { name: 'Add condition' }),
    );
    first = screen.getByRole('group', { name: 'Condition 1' });
    await user.click(within(first).getByRole('button', { name: /Field/ }));
    await user.keyboard('{Escape}');
    await user.click(within(root).getByRole('button', { name: 'Add group' }));
    expect(first).toHaveAccessibleDescription('Choose a field');
    await pick(user, first, 'Field', 'Kind');
    await pick(user, first, 'Value', 'Component');
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'Component' });
    expect(first).not.toHaveAccessibleDescription();

    const nested = screen.getAllByRole('group', {
      name: 'All of the following',
    })[0];
    // Groups can only be two levels deep here.
    expect(
      within(nested).queryByRole('button', { name: 'Add group' }),
    ).toBeNull();

    const second = screen.getByRole('group', { name: 'Condition 2' });
    await pick(user, second, 'Field', 'Lifecycle');
    await user.type(
      within(second).getByRole('textbox', { name: 'Value' }),
      'experimental',
    );
    await user.click(
      within(nested).getByRole('switch', { name: 'Exclude matches' }),
    );
    expect(onChange).toHaveBeenLastCalledWith({
      $any: [
        { kind: 'Component' },
        { $not: { 'spec.lifecycle': 'experimental' } },
      ],
    });

    // Move the first condition into the nested group.
    await user.click(
      screen.getByRole('button', { name: 'Actions for condition 1' }),
    );
    await user.hover(screen.getByRole('menuitem', { name: 'Move to group' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Group 1 (all)' }),
    );
    // A group with one condition left is written without the group.
    expect(onChange).toHaveBeenLastCalledWith({
      $not: {
        $all: [{ 'spec.lifecycle': 'experimental' }, { kind: 'Component' }],
      },
    });
  });

  it('builds and rearranges a filter in the builder by keyboard alone', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Harness mode="advanced" onChange={onChange} />);
    const root = screen.getByRole('group', { name: 'All of the following' });

    // Add a condition and fill it in.
    await tabTo(user, () =>
      within(root).getByRole('button', { name: 'Add condition' }),
    );
    await user.keyboard('{Enter}');
    await screen.findByRole('group', { name: 'Condition 1' });
    const first = () => screen.getByRole('group', { name: 'Condition 1' });
    await tabTo(user, () =>
      within(first()).getByRole('button', { name: /Field/ }),
    );
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('Kind{Enter}');
    await tabTo(user, () =>
      within(first()).getByRole('combobox', { name: 'Value' }),
    );
    await user.keyboard('API');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'API' });

    // Add a second condition with a typed value.
    await tabTo(user, () =>
      within(root).getByRole('button', { name: 'Add condition' }),
    );
    await user.keyboard('{Enter}');
    await screen.findByRole('group', { name: 'Condition 2' });
    const second = () => screen.getByRole('group', { name: 'Condition 2' });
    await tabTo(user, () =>
      within(second()).getByRole('button', { name: /Field/ }),
    );
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('Lifecycle{Enter}');
    await tabTo(user, () =>
      within(second()).getByRole('textbox', { name: 'Value' }),
    );
    await user.keyboard('experimental');
    expect(onChange).toHaveBeenLastCalledWith({
      $all: [{ kind: 'API' }, { 'spec.lifecycle': 'experimental' }],
    });

    // Switch the group to "any": Enter opens the list, arrows move, Enter picks.
    const match = () =>
      within(root).getAllByRole('button', { name: /Match/ })[0];
    await tabTo(user, match);
    await user.keyboard('{Enter}');
    await screen.findByRole('option', { name: 'any' });
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({
      $any: [{ kind: 'API' }, { 'spec.lifecycle': 'experimental' }],
    });

    // Move the second condition up from its actions menu.
    await tabTo(user, () =>
      screen.getByRole('button', { name: 'Actions for condition 2' }),
    );
    await user.keyboard('{Enter}');
    await screen.findByRole('menu');
    while (
      document.activeElement !==
      screen.getByRole('menuitem', { name: 'Move up' })
    ) {
      await user.keyboard('{ArrowDown}');
    }
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({
      $any: [{ 'spec.lifecycle': 'experimental' }, { kind: 'API' }],
    });

    // Delete the first condition; focus moves on to the next one.
    await tabTo(user, () =>
      screen.getByRole('button', { name: 'Actions for condition 1' }),
    );
    await user.keyboard('{Enter}');
    await screen.findByRole('menu');
    await user.keyboard('{End}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'API' });
    expect(
      within(screen.getByRole('group', { name: 'Condition 1' })).getByRole(
        'button',
        { name: /Field/ },
      ),
    ).toHaveFocus();
  });

  it('keeps conditions it cannot edit when a sibling changes', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <Harness
        mode="advanced"
        onChange={onChange}
        initial={
          {
            $all: [{ kind: 'Component' }, { 'metadata.tags': { $custom: 1 } }],
          } as FilterPredicate
        }
      />,
    );
    expect(screen.getByText('{"metadata.tags":{"$custom":1}}')).toBeTruthy();
    await pick(
      user,
      screen.getByRole('group', { name: 'Condition 1' }),
      'Value',
      'API',
    );
    expect(onChange).toHaveBeenLastCalledWith({
      $all: [{ kind: 'API' }, { 'metadata.tags': { $custom: 1 } }],
    });
  });

  it('keeps unapplied changes discardable in the JSON view', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <Harness
        mode="advanced"
        applyMode="manual"
        onChange={onChange}
        initial={{ kind: 'API' }}
      />,
    );
    const first = screen.getByRole('group', { name: 'Condition 1' });
    await pick(user, first, 'Value', 'Component');
    expect(onChange).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'Editor view: Advanced' }),
    );
    await user.click(
      await screen.findByRole('option', { name: 'Edit as JSON' }),
    );
    const textArea = screen.getByRole('textbox', { name: 'Filters as JSON' });
    expect(textArea).toHaveValue('{\n  "kind": "Component"\n}');
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(textArea).toHaveValue('{\n  "kind": "API"\n}');
    expect(
      screen.queryByRole('button', { name: 'Discard changes' }),
    ).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('edits conditions on list items in a nested builder', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(
      <Harness
        mode="advanced"
        onChange={onChange}
        initial={{ relations: { $contains: { type: 'ownedBy' } } }}
      />,
    );
    await user.click(
      screen.getByRole('button', { name: /Relation type is "ownedBy"/ }),
    );
    const dialog = await screen.findByRole('dialog');
    const item = within(dialog).getByRole('group', { name: 'Condition 1' });
    const value = within(item).getByRole('textbox', { name: 'Value' });
    expect(value).toHaveValue('ownedBy');
    await user.clear(value);
    await user.type(value, 'partOf');
    expect(onChange).toHaveBeenLastCalledWith({
      relations: { $contains: { type: 'partOf' } },
    });
  });

  it('edits the filter as JSON', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const { container } = render(
      <Harness mode="json" onChange={onChange} initial={{ kind: 'API' }} />,
    );
    const textArea = screen.getByRole('textbox', { name: 'Filters as JSON' });
    expect(textArea).toHaveValue('{\n  "kind": "API"\n}');
    expect(textArea).toHaveAccessibleDescription(
      'Press Ctrl+Enter or select Apply to update the filter.',
    );
    const apply = screen.getByRole('button', { name: 'Apply' });
    expect(apply).toBeDisabled();
    await expectNoAxeViolations(container);

    // Apply turns on with unapplied edits and keeps focus in the text area.
    await user.clear(textArea);
    await user.type(textArea, '{{"kind": ');
    await user.tab();
    expect(apply).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Not valid JSON',
    );
    expect(textArea).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();

    await user.clear(textArea);
    await user.type(textArea, '{{"kind": "System"}');
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'System' });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(apply).toBeDisabled();
  });
});
