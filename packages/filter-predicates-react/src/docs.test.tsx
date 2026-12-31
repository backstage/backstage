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
import { render, screen } from '@testing-library/react';
import { FilterPredicate } from '@backstage/filter-predicates';
import { BUIProvider, Button, TextField } from '@backstage/ui';
import {
  createFilterOperator,
  defaultFilterOperators,
  describeFilterPredicate,
  FilterFieldDefinition,
  FilterPredicateBuilder,
  FilterPredicateEditor,
  FilterPredicateSummary,
  FilterValueEditorProps,
  parseFilterEditorTree,
  serializeFilterEditorTree,
  useFilterPredicateEditor,
} from '.';

// These examples mirror docs/filter-predicates/react-*.md. Keep them in sync.

// react-editor.md: Add an editor
const fields: FilterFieldDefinition[] = [
  {
    path: 'kind',
    label: 'Kind',
    type: 'enum',
    values: [{ value: 'Component' }, { value: 'API' }, { value: 'Resource' }],
  },
  { path: 'spec.type', label: 'Type', type: 'string' },
  { path: 'spec.owner', label: 'Owner', type: 'string' },
  { path: 'metadata.tags', label: 'Tags', type: 'array' },
];

function EntityFilter(props: { initial?: FilterPredicate }) {
  const [filter, setFilter] = useState<FilterPredicate | undefined>(
    props.initial,
  );
  return (
    <FilterPredicateEditor
      label="Entity filter"
      fields={fields}
      value={filter}
      onChange={setFilter}
    />
  );
}

// react-editor.md: Load values as the user types
const ownerField: FilterFieldDefinition = {
  path: 'spec.owner',
  label: 'Owner',
  type: 'string',
  values: {
    async load({ search }) {
      return { items: [{ value: `group:default/${search}`, label: search }] };
    },
  },
};

// react-customizing.md: Add an operator
const ownedByTeam = createFilterOperator<string>({
  id: 'ownedByTeam',
  label: 'is owned by team',
  arity: 1,
  appliesTo: ['string'],
  match(value) {
    return typeof value === 'string' && value.startsWith('group:')
      ? { value: value.slice('group:'.length) }
      : undefined;
  },
  emit: (path, value) => ({ [path]: `group:${value}` } as FilterPredicate),
});

const operators = [ownedByTeam, ...defaultFilterOperators];

// react-customizing.md: Replace a value editor
function TeamNameEditor(props: FilterValueEditorProps<string>) {
  return (
    <TextField
      label={props.label}
      aria-label={props.showLabel ? undefined : props.label}
      value={props.value ?? ''}
      onChange={value => props.onChange(value || undefined)}
      placeholder="Team name"
    />
  );
}

// react-customizing.md: Build your own editor
function SplitFilterEditor(props: {
  value: FilterPredicate | undefined;
  onChange: (value: FilterPredicate | undefined) => void;
}) {
  const editor = useFilterPredicateEditor({
    fields,
    value: props.value,
    onChange: props.onChange,
    applyMode: 'manual',
  });

  return (
    <>
      <FilterPredicateBuilder label="Conditions" editor={editor} />
      <FilterPredicateSummary value={editor.predicate} fields={fields} />
      <Button isDisabled={!editor.isDirty} onPress={editor.apply}>
        Save filter
      </Button>
    </>
  );
}

describe('docs examples', () => {
  it('renders the basic editor and describes its filter', async () => {
    render(
      <BUIProvider>
        <EntityFilter
          initial={{
            kind: 'Component',
            'metadata.tags': { $contains: 'java' },
          }}
        />
      </BUIProvider>,
    );
    expect(
      await screen.findByRole('group', { name: 'Entity filter' }),
    ).toBeInTheDocument();
    expect(
      describeFilterPredicate(
        { kind: 'Component', 'metadata.tags': { $contains: 'java' } },
        { fields },
      ),
    ).toBe('Kind is "Component" and Tags includes "java"');
    await expect(
      (ownerField.values as { load: Function }).load({
        search: 'platform',
        signal: new AbortController().signal,
      }),
    ).resolves.toEqual({
      items: [{ value: 'group:default/platform', label: 'platform' }],
    });
  });

  it('round-trips the custom operator and uses its value editor', async () => {
    const predicate = { 'spec.owner': 'group:platform' };
    const tree = parseFilterEditorTree(predicate, { fields, operators });
    expect(tree.children[0]).toMatchObject({
      kind: 'rule',
      operatorId: 'ownedByTeam',
      value: 'platform',
    });
    expect(serializeFilterEditorTree(tree, { operators }).predicate).toEqual(
      predicate,
    );

    render(
      <BUIProvider>
        <FilterPredicateEditor
          label="Entity filter"
          fields={fields}
          operators={operators}
          slots={{ valueEditors: { ownedByTeam: TeamNameEditor } }}
          value={predicate}
          onChange={() => {}}
          defaultMode="advanced"
        />
      </BUIProvider>,
    );
    expect(await screen.findByPlaceholderText('Team name')).toHaveValue(
      'platform',
    );
  });

  it('renders the headless split editor', async () => {
    render(
      <BUIProvider>
        <SplitFilterEditor value={{ kind: 'API' }} onChange={() => {}} />
      </BUIProvider>,
    );
    expect(
      await screen.findByRole('button', { name: 'Save filter' }),
    ).toBeDisabled();
    expect(screen.getByText('Kind is "API"')).toBeInTheDocument();
  });
});
