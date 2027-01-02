---
id: evaluating
title: Evaluating Filter Predicates
sidebar_label: Evaluating
description: Match values against filter predicates in frontend and backend code
---

The `@backstage/filter-predicates` package evaluates predicates in memory. It
works in both frontend and backend code.

```bash title="From your plugin directory"
yarn --cwd <plugin-dir> add @backstage/filter-predicates
```

## Check a single value

`evaluateFilterPredicate` returns whether a value matches a predicate:

```ts
import { evaluateFilterPredicate } from '@backstage/filter-predicates';

const isService = evaluateFilterPredicate(
  { kind: 'Component', 'spec.type': 'service' },
  entity,
);
```

## Filter a list

`filterPredicateToFilterFunction` returns a function that you can pass to
`Array.prototype.filter`:

```ts
import { filterPredicateToFilterFunction } from '@backstage/filter-predicates';

const javaComponents = entities.filter(
  filterPredicateToFilterFunction({
    kind: 'Component',
    'metadata.tags': { $contains: 'java' },
  }),
);
```

If you evaluate the same predicate many times, create the function once and
reuse it.

## Strict comparisons

By default, comparisons are lenient:

- Strings are compared without regard to letter case, so `Service` matches
  `service`.
- A number is compared with any other value by its string form, so `2` matches
  `"2"`.

Both functions take options that make comparisons strict:

| Option     | Values                           | Effect of `strict`                                               |
| ---------- | -------------------------------- | ---------------------------------------------------------------- |
| `case`     | `'ignore'` (default), `'strict'` | Strings must match exactly, including in `$in` and `$hasPrefix`. |
| `coercion` | `'string'` (default), `'strict'` | Values must have the same type to match.                         |

```ts
const allowed = evaluateFilterPredicate(predicate, claims, {
  case: 'strict',
  coercion: 'strict',
});
```

:::warning

Use strict comparisons whenever a predicate decides access, for example when it
checks token claims, user identifiers or permissions. Lenient matching can let
values through that differ only in letter case or type.

:::

These options are set by the code that evaluates the predicate, not by the
predicate itself. Whoever writes the predicate, for example in app config,
can't change how it's compared.

## Errors

A logical operator that shares its object with other keys, such as
`{ "$any": [...], "kind": "API" }`, throws an `InputError`. Validate predicates
from untrusted sources before you evaluate them. See
[Validating predicates](./validating.md).

## Reading values by path

`getJsonValueAtPath` is the lookup that predicates use for field paths. You can
use it on its own to read a value the same way a predicate would:

```ts
import { getJsonValueAtPath } from '@backstage/filter-predicates';

const owner = getJsonValueAtPath(entity, 'spec.owner');
```

The lookup accepts keys that contain dots and doesn't reach into arrays.
