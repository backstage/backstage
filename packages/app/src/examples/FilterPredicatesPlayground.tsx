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

import { useMemo, useState } from 'react';
import useAsync from 'react-use/esm/useAsync';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import {
  FilterPredicate,
  filterPredicateToFilterFunction,
} from '@backstage/filter-predicates';
import {
  FilterFieldDefinition,
  FilterPredicateEditor,
  FilterPredicateSummary,
} from '@backstage/filter-predicates-react';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import {
  Card,
  CardBody,
  CardHeader,
  CellText,
  ColumnConfig,
  Container,
  Flex,
  Table,
  Text,
} from '@backstage/ui';

type EntityRow = {
  id: string;
  entity: Entity;
};

// The distinct string values found at a path across the loaded entities,
// offered as suggestions in the editor.
function valuesAt(entities: Entity[], read: (entity: Entity) => unknown) {
  const values = new Set<string>();
  for (const entity of entities) {
    const value = read(entity);
    for (const item of Array.isArray(value) ? value : [value]) {
      if (typeof item === 'string' && item) {
        values.add(item);
      }
    }
  }
  return [...values].sort().map(value => ({ value }));
}

function buildFields(entities: Entity[]): FilterFieldDefinition[] {
  return [
    {
      path: 'kind',
      label: 'Kind',
      type: 'enum',
      values: valuesAt(entities, e => e.kind),
    },
    {
      path: 'metadata.name',
      label: 'Name',
      type: 'string',
      group: 'Metadata',
    },
    {
      path: 'metadata.namespace',
      label: 'Namespace',
      type: 'string',
      group: 'Metadata',
      values: valuesAt(entities, e => e.metadata.namespace),
    },
    {
      path: 'metadata.tags',
      label: 'Tags',
      type: 'array',
      group: 'Metadata',
      values: valuesAt(entities, e => e.metadata.tags),
    },
    {
      path: 'spec.type',
      label: 'Type',
      type: 'string',
      group: 'Spec',
      values: valuesAt(entities, e => e.spec?.type),
    },
    {
      path: 'spec.owner',
      label: 'Owner',
      type: 'string',
      group: 'Spec',
      values: valuesAt(entities, e => e.spec?.owner),
    },
    {
      path: 'spec.lifecycle',
      label: 'Lifecycle',
      type: 'enum',
      group: 'Spec',
      values: valuesAt(entities, e => e.spec?.lifecycle),
    },
    {
      path: 'spec.system',
      label: 'System',
      type: 'string',
      group: 'Spec',
      values: valuesAt(entities, e => e.spec?.system),
    },
  ];
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const columns: ColumnConfig<EntityRow>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    defaultWidth: '2fr',
    cell: ({ entity }) => (
      <CellText title={entity.metadata.title ?? entity.metadata.name} />
    ),
  },
  {
    id: 'kind',
    label: 'Kind',
    cell: ({ entity }) => <CellText title={entity.kind} />,
  },
  {
    id: 'type',
    label: 'Type',
    cell: ({ entity }) => <CellText title={text(entity.spec?.type)} />,
  },
  {
    id: 'owner',
    label: 'Owner',
    cell: ({ entity }) => <CellText title={text(entity.spec?.owner)} />,
  },
  {
    id: 'lifecycle',
    label: 'Lifecycle',
    cell: ({ entity }) => <CellText title={text(entity.spec?.lifecycle)} />,
  },
  {
    id: 'tags',
    label: 'Tags',
    cell: ({ entity }) => (
      <CellText title={(entity.metadata.tags ?? []).join(', ')} />
    ),
  },
];

const initialFilter: FilterPredicate = { kind: 'Component' };

export function FilterPredicatesPlayground() {
  const catalogApi = useApi(catalogApiRef);
  const [filter, setFilter] = useState<FilterPredicate | undefined>(
    initialFilter,
  );

  const {
    value: entities,
    loading,
    error,
  } = useAsync(
    async () => (await catalogApi.getEntities()).items,
    [catalogApi],
  );

  const fields = useMemo(() => buildFields(entities ?? []), [entities]);

  const rows = useMemo(() => {
    const all = (entities ?? []).map(entity => ({
      id: stringifyEntityRef(entity),
      entity,
    }));
    if (!filter) {
      return all;
    }
    const matches = filterPredicateToFilterFunction<Entity>(filter);
    return all.filter(row => matches(row.entity));
  }, [entities, filter]);

  return (
    <Container>
      <Flex direction="column" gap="6" py="6">
        <Card>
          <CardHeader>
            <Text variant="title-small">Filter</Text>
          </CardHeader>
          <CardBody>
            <FilterPredicateEditor
              label="Entity filter"
              fields={fields}
              value={filter}
              onChange={setFilter}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <Text variant="title-small">Summary</Text>
          </CardHeader>
          <CardBody>
            <FilterPredicateSummary value={filter} fields={fields} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <Text variant="title-small">
              {entities
                ? `Matching entities (${rows.length} of ${entities.length})`
                : 'Matching entities'}
            </Text>
          </CardHeader>
          <CardBody>
            <Table
              columnConfig={columns}
              data={entities ? rows : undefined}
              isPending={loading}
              error={error}
              pagination={{ type: 'none' }}
              emptyState={<Text>No entities match this filter.</Text>}
              rowConfig={{
                getHref: ({ entity }) =>
                  `/catalog/${
                    entity.metadata.namespace ?? 'default'
                  }/${entity.kind.toLocaleLowerCase('en-US')}/${
                    entity.metadata.name
                  }`,
              }}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <Text variant="title-small">Predicate</Text>
          </CardHeader>
          <CardBody>
            <pre style={{ margin: 0 }}>
              {filter ? JSON.stringify(filter, null, 2) : '(empty filter)'}
            </pre>
          </CardBody>
        </Card>
      </Flex>
    </Container>
  );
}
