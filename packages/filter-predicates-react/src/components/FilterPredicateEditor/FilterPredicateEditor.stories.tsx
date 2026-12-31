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

import { ComponentType, useState } from 'react';
import { FilterPredicate } from '@backstage/filter-predicates';
import { BUIProvider, Text } from '@backstage/ui';
import {
  createFilterOperator,
  defaultFilterOperators,
  FilterFieldDefinition,
} from '../../core';
import { FilterPredicateEditor, FilterPredicateEditorProps } from '.';

export default {
  title: 'Filter predicates/FilterPredicateEditor',
  decorators: [
    (Story: ComponentType<{}>) => (
      <BUIProvider>
        <div style={{ maxWidth: 900 }}>
          <Story />
        </div>
      </BUIProvider>
    ),
  ],
  tags: ['!manifest'],
};

const owners = ['backend', 'frontend', 'platform', 'security', 'data'];

const fields: FilterFieldDefinition[] = [
  {
    path: 'kind',
    label: 'Kind',
    type: 'enum',
    group: 'Entity',
    values: ['Component', 'API', 'System', 'Resource'].map(value => ({
      value,
    })),
  },
  {
    path: 'metadata.name',
    label: 'Name',
    type: 'string',
    group: 'Entity',
  },
  {
    path: 'metadata.tags',
    label: 'Tags',
    type: 'array',
    group: 'Entity',
    allowCustomValues: true,
    values: ['java', 'go', 'python', 'typescript'].map(value => ({ value })),
  },
  {
    path: 'spec.type',
    label: 'Type',
    type: 'string',
    group: 'Spec',
    values: ['service', 'website', 'library'].map(value => ({ value })),
    allowCustomValues: true,
  },
  {
    path: 'spec.lifecycle',
    label: 'Lifecycle',
    type: 'enum',
    group: 'Spec',
    values: ['experimental', 'production', 'deprecated'].map(value => ({
      value,
    })),
  },
  {
    path: 'spec.owner',
    label: 'Owner',
    type: 'string',
    group: 'Spec',
    values: {
      async load({ search, signal }) {
        await new Promise(resolve => setTimeout(resolve, 300));
        signal.throwIfAborted();
        return {
          items: owners
            .filter(o => o.includes(search.toLowerCase()))
            .map(o => ({ value: `group:${o}`, label: o })),
        };
      },
    },
  },
  {
    path: 'relations',
    label: 'Relations',
    type: 'object-array',
    group: 'Relations',
    itemFields: [
      {
        path: 'type',
        label: 'Relation type',
        type: 'enum',
        values: ['ownedBy', 'partOf', 'dependsOn'].map(value => ({ value })),
      },
      { path: 'targetRef', label: 'Target', type: 'string' },
    ],
  },
];

function Editor(
  props: Partial<FilterPredicateEditorProps> & { initial?: FilterPredicate },
) {
  const { initial, ...rest } = props;
  const [value, setValue] = useState<FilterPredicate | undefined>(initial);
  return (
    <>
      <FilterPredicateEditor
        label="Filters"
        fields={fields}
        {...rest}
        value={value}
        onChange={setValue}
      />
      <Text as="div" variant="body-small" color="secondary">
        <pre>{JSON.stringify(value, null, 2) ?? 'undefined'}</pre>
      </Text>
    </>
  );
}

const sample: FilterPredicate = {
  $all: [
    { kind: 'Component' },
    { 'spec.type': { $in: ['service', 'website'] } },
    {
      $any: [
        { 'spec.lifecycle': 'production' },
        { 'metadata.tags': { $contains: 'java' } },
      ],
    },
  ],
};

export const Simple = () => <Editor initial={sample} defaultMode="simple" />;

export const Advanced = () => (
  <Editor initial={sample} defaultMode="advanced" />
);

export const Json = () => <Editor initial={sample} defaultMode="json" />;
Json.storyName = 'JSON';

export const Empty = () => <Editor />;

export const AsyncValues = () => (
  <Editor
    defaultMode="advanced"
    initial={{ 'spec.owner': { $in: ['group:platform'] } }}
  />
);

const isTeam = createFilterOperator<string>({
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

export const CustomOperator = () => (
  <Editor
    defaultMode="advanced"
    operators={[isTeam, ...defaultFilterOperators]}
    initial={{ 'spec.owner': 'group:platform' }}
  />
);

export const UnknownOperator = () => (
  <Editor
    defaultMode="advanced"
    initial={
      {
        $all: [{ kind: 'API' }, { 'metadata.tags': { $regex: '^team-' } }],
      } as FilterPredicate
    }
  />
);

export const ManualApply = () => (
  <Editor applyMode="manual" defaultMode="advanced" initial={sample} />
);

export const DepthLimit = () => (
  <Editor maxDepth={2} defaultMode="advanced" initial={sample} />
);
