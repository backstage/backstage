---
id: react-customizing
title: Customizing the Filter Predicate Editor
sidebar_label: Customizing
description: Add operators, replace parts of the editor, or build your own filter UI
---

The filter editor works out of the box with the operators listed in
[Define fields](./react-editor.md#define-fields). This page shows how to change
what users can express and how each part looks.

## Add an operator

An _operator_ is what the user picks between the field and the value, such as
"is any of". Each operator knows how to write its condition as a predicate, and
how to recognize that predicate when the editor loads it.

Create one with `createFilterOperator` and pass it to the editor along with the
default operators. This example lets users pick an owning team by name, and
stores it as a group reference:

```tsx
import { FilterPredicate } from '@backstage/filter-predicates';
import {
  createFilterOperator,
  defaultFilterOperators,
  FilterPredicateEditor,
} from '@backstage/filter-predicates-react';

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

<FilterPredicateEditor
  label="Entity filter"
  fields={fields}
  operators={operators}
  value={filter}
  onChange={setFilter}
/>;
```

| Property    | Description                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `id`        | A unique id. Also the key for a custom value editor.                                                                               |
| `label`     | The text shown to users.                                                                                                           |
| `arity`     | How many values the operator takes: `0`, `1`, `'many'`, or `'predicate'` for a nested condition on each item of an `object-array`. |
| `appliesTo` | The field types the operator is offered for.                                                                                       |
| `emit`      | Returns the predicate for a path and value.                                                                                        |
| `match`     | Given what's at a path in a loaded predicate, returns the value if this operator wrote it, or `undefined` if not.                  |
| `negates`   | The id of the operator that this one is the opposite of. A `$not` around that operator then loads as this one.                     |
| `listForm`  | The id of the operator to switch to when the user picks more than one value.                                                       |

Operators are tried in order when a predicate loads, and the first `match` that
returns a value wins. Put more specific operators, like `ownedByTeam`, before
the defaults. An operator without `match` is only ever chosen by users.

Operators must emit predicates that use the [standard syntax](./syntax.md), so
that `@backstage/filter-predicates` and the catalog can evaluate them.

## Replace a value editor

The editor picks a value input from how many values the operator takes and the field's type.
To use your own input for one operator, pass it in `slots.valueEditors`, keyed
by operator id:

```tsx
import {
  FilterPredicateEditor,
  FilterValueEditorProps,
} from '@backstage/filter-predicates-react';
import { TextField } from '@backstage/ui';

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

<FilterPredicateEditor
  label="Entity filter"
  fields={fields}
  operators={operators}
  slots={{ valueEditors: { ownedByTeam: TeamNameEditor } }}
  value={filter}
  onChange={setFilter}
/>;
```

Call `onChange` with `undefined` when the value is empty, so the editor can
show that the condition is incomplete. Use `showLabel` to decide whether to
show the label visibly. When it's `false`, still pass the label to assistive
technology, for example with `aria-label`.

## Slots

`slots` replaces whole parts of the editor. Each slot receives the same props as
the built-in component, which is also exported, so you can wrap the default
instead of starting from scratch.

| Slot             | Built-in component     | Replaces                                                |
| ---------------- | ---------------------- | ------------------------------------------------------- |
| `FieldPicker`    | `FilterFieldPicker`    | The field picker in each condition.                     |
| `OperatorPicker` | `FilterOperatorPicker` | The operator picker in each condition.                  |
| `ValueEditor`    | `FilterValueEditor`    | The value input, for operators without their own entry. |
| `valueEditors`   | None                   | The value input for specific operators, by id.          |
| `RuleActions`    | `FilterRuleActions`    | The actions menu on conditions and groups.              |

## Keep conditions the editor can't show

Some predicates contain parts the editor has no operator for, such as an
unknown `$regex` matcher or a condition written for another tool. The editor
never drops these. The **Advanced** mode shows each one as read-only JSON with
**Edit in JSON** and **Delete** actions, and writes it back unchanged.

Conditions on paths that aren't in `fields` are editable by default, using the
path as the label. Set `allowUnknownFields` to `false` to show them as
read-only JSON instead.

## Build your own editor

The `useFilterPredicateEditor` hook holds the editor state without rendering
anything. Use it to place the built-in views separately, or to build a
completely different UI on the same model.

```tsx
import {
  FilterPredicateBuilder,
  FilterPredicateSummary,
  useFilterPredicateEditor,
} from '@backstage/filter-predicates-react';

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
```

The hook returns:

| Property                      | Description                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `tree`                        | The predicate as a tree of groups, conditions and raw parts, with stable ids.                            |
| `predicate`                   | The predicate the tree currently produces, including changes not yet applied.                            |
| `errors`                      | Conditions that are incomplete, such as a missing value. These are left out of `predicate`.              |
| `ops`                         | Functions that change the tree, such as `addRule`, `setValue`, `move` and `remove`.                      |
| `isDirty`, `apply`, `reset`   | With `applyMode: 'manual'`, whether there are changes not yet applied, and how to apply or discard them. |
| `getField`, `getOperatorsFor` | Look up a field, and the operators offered for it.                                                       |

Each function in `ops` returns a reason when the change isn't allowed, such as
adding a group beyond `maxDepth`, and `undefined` otherwise. Show the reason to
the user rather than failing silently.

The tree functions are also exported on their own, such as
`parseFilterEditorTree`, `serializeFilterEditorTree` and `addFilterRule`, for
code that works with the tree outside React.
