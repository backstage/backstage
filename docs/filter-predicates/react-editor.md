---
id: react-editor
title: Editing Filter Predicates in React
sidebar_label: Editor
description: Add a filter predicate editor built with Backstage UI to your plugin
---

:::note

`@backstage/filter-predicates-react` is in early development, and its API might
change between releases.

:::

The `@backstage/filter-predicates-react` package provides a filter editor built
with [Backstage UI](https://ui.backstage.io). It reads and writes
[filter predicates](./index.md), so whatever a user builds can be stored,
sent to the catalog API, or evaluated with `@backstage/filter-predicates`.

The editor has three modes:

- **Simple** shows each condition as a chip. It suits short lists of
  conditions that all must match, like the filters above a table.
- **Advanced** shows a builder with nested groups, where each group matches all
  or any of its conditions and can be negated.
- **JSON** lets the user edit the predicate as text.

Users switch modes from a small menu at the top of the editor, which shows
the current mode.

## Install

```bash title="From your plugin directory"
yarn --cwd <plugin-dir> add @backstage/filter-predicates-react
```

Your app must already load the Backstage UI styles. See
[Backstage UI](https://ui.backstage.io) for setup.

## Add an editor

`FilterPredicateEditor` is a controlled component. Pass it the current
predicate, a callback for changes, and the fields that users can filter on.

```tsx
import { useState } from 'react';
import { FilterPredicate } from '@backstage/filter-predicates';
import {
  FilterFieldDefinition,
  FilterPredicateEditor,
} from '@backstage/filter-predicates-react';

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

export function EntityFilter() {
  const [filter, setFilter] = useState<FilterPredicate | undefined>();

  return (
    <FilterPredicateEditor
      label="Entity filter"
      fields={fields}
      value={filter}
      onChange={setFilter}
    />
  );
}
```

`onChange` receives `undefined` when the filter is empty.

## Define fields

Each field describes one path that users can filter on.

| Property            | Description                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `path`              | The dot-separated path in the filtered value, such as `spec.owner`.                                             |
| `label`             | The name shown to users.                                                                                        |
| `type`              | One of `string`, `number`, `boolean`, `enum`, `array` or `object-array`. Decides the operators offered.         |
| `values`            | Suggested values: a list, or a loader for values fetched as the user types.                                     |
| `allowCustomValues` | Whether users can enter values that aren't in `values`. Defaults to `true` only when the field has no `values`. |
| `group`             | A heading to group the field under in the field picker.                                                         |
| `operators`         | Limits the field to these operator ids.                                                                         |
| `itemFields`        | For `object-array` fields, the fields of each item, such as `type` and `targetRef` for relations.               |
| `description`       | Extra help text for the field.                                                                                  |

The operators offered for each type are:

| Type                       | Operators                                                 |
| -------------------------- | --------------------------------------------------------- |
| `string`, `number`, `enum` | is, is not, is any of, is none of, exists, does not exist |
| `string`                   | Also starts with.                                         |
| `boolean`                  | is, exists, does not exist                                |
| `array`                    | includes, includes all of, exists, does not exist         |
| `object-array`             | has an item matching, exists, does not exist              |

### Load values as the user types

For values that come from an API, pass a `load` function instead of a list. It
receives the search text, an optional cursor for paging, and an abort signal
that fires when the user types again.

```tsx
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { useApi } from '@backstage/core-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';

function useOwnerField(): FilterFieldDefinition {
  const catalogApi = useApi(catalogApiRef);
  return {
    path: 'spec.owner',
    label: 'Owner',
    type: 'string',
    values: {
      async load({ search }) {
        const { items } = await catalogApi.queryEntities({
          filter: { kind: 'Group' },
          fullTextFilter: { term: search },
          limit: 20,
        });
        return {
          items: items.map(entity => ({
            value: stringifyEntityRef(entity),
            label: entity.metadata.title ?? entity.metadata.name,
          })),
        };
      },
    },
  };
}
```

Remember to keep the returned field stable between renders, for example with
`useMemo`.

## Choose modes

By default, the editor offers all three modes and starts in **Simple**. Use
`modes` to choose which modes are offered and `defaultMode` to choose where it
starts:

```tsx
<FilterPredicateEditor
  label="Visible on"
  fields={fields}
  value={filter}
  onChange={setFilter}
  modes={['advanced', 'json']}
  defaultMode="advanced"
/>
```

With a single mode, the mode menu is hidden. To control the mode yourself,
pass `mode` and `onModeChange`.

If a predicate has parts the chips can't show, such as an `$any` group, the
**Simple** mode shows a button that counts them and opens the **Advanced**
mode.

## Choose when changes apply

By default, every change calls `onChange` straight away. When applying a filter
is expensive, such as a request to the backend, set `applyMode` to `manual`.
The editor then shows **Apply** and **Discard changes** buttons, and calls
`onChange` only when the user applies.

```tsx
<FilterPredicateEditor
  label="Entity filter"
  fields={fields}
  value={filter}
  onChange={setFilter}
  applyMode="manual"
/>
```

In the **JSON** mode, edits apply when the user selects the JSON view's own
**Apply** button, presses `Cmd+Enter` or `Ctrl+Enter`, or leaves the field.
If the user switches to the **JSON** mode before applying changes made in
another mode, **Discard changes** stays available there.

## Show how many items match

Pass `matchCount` to tell the user how many items the current filter matches.
The editor announces the count to screen readers shortly after it stops
changing.

```tsx
<FilterPredicateEditor
  label="Entity filter"
  fields={fields}
  value={filter}
  onChange={setFilter}
  matchCount={entities.length}
/>
```

## Limit nesting

The **Advanced** mode allows groups to be nested three levels deep by default.
Set `maxDepth` to change this. Predicates that are already deeper still load,
but users can't add more groups beyond the limit.

## Show a filter without editing it

`FilterPredicateSummary` shows a predicate as read-only text or chips. Use it
in places like a card that lists saved filters.

```tsx
import { FilterPredicateSummary } from '@backstage/filter-predicates-react';

<FilterPredicateSummary value={filter} fields={fields} />;
```

To get the same description as a string, for example for a title or a tooltip,
use `describeFilterPredicate`:

```ts
import { describeFilterPredicate } from '@backstage/filter-predicates-react';

const text = describeFilterPredicate(filter, { fields });
// Kind is "Component" and Tags includes "java"
```

## Use one mode on its own

Each mode is also available as its own component:
`FilterPredicateChips`, `FilterPredicateBuilder` and `FilterPredicateCode`.
The chips and builder take the state from the `useFilterPredicateEditor` hook,
so you can place them separately on a page. See
[Build your own editor](./react-customizing.md#build-your-own-editor).

## Next steps

- [Customizing the editor](./react-customizing.md)
- [Editor accessibility](./react-accessibility.md)
