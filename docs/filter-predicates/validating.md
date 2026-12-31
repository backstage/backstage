---
id: validating
title: Validating Filter Predicates
sidebar_label: Validating
description: Accept filter predicates from users, app config and extension config schemas
---

Check a predicate before you evaluate or store it whenever it comes from
outside your code, such as a request body, app config or user input.

## Parse an unknown value

`parseFilterPredicate` checks that a value is a valid predicate and returns it
with the `FilterPredicate` type. It throws an `InputError` that describes the
problem if the value isn't valid.

```ts
import { parseFilterPredicate } from '@backstage/filter-predicates';

const predicate = parseFilterPredicate(request.body.filter);
```

Keys that start with `$` must be one of the operators listed in the
[syntax reference](./syntax.md). Any other operator fails validation.

## Read a predicate from config

Use `readFilterPredicateFromConfig` for a required predicate and
`readOptionalFilterPredicateFromConfig` for an optional one. Pass `key` to read
from a key inside the config object. Errors include the key that failed.

```yaml title="app-config.yaml"
myPlugin:
  include:
    kind: Component
    spec.lifecycle:
      $in: [production, experimental]
```

```ts
import { readOptionalFilterPredicateFromConfig } from '@backstage/filter-predicates';

const include = readOptionalFilterPredicateFromConfig(
  config.getConfig('myPlugin'),
  { key: 'include' },
);
```

## Use a predicate in a zod schema

The package provides schemas for both major versions of
[zod](https://zod.dev):

- `createZodV4FilterPredicateSchema()` returns a zod v4 schema.
- `createZodV3FilterPredicateSchema(z)` returns a zod v3 schema. Pass in the
  `z` from your own zod v3 import.

For example, a new frontend system extension can accept a predicate in its
config schema, then turn it into a filter function:

```tsx
import {
  createZodV4FilterPredicateSchema,
  filterPredicateToFilterFunction,
} from '@backstage/filter-predicates';
import { z } from 'zod/v4';

export const myPage = PageBlueprint.makeWithOverrides({
  configSchema: {
    filter: createZodV4FilterPredicateSchema().optional(),
  },
  factory(originalFactory, { config }) {
    const filter = config.filter
      ? filterPredicateToFilterFunction(config.filter)
      : () => true;
    return originalFactory({
      path: '/my-page',
      loader: () => import('./MyPage').then(m => <m.MyPage filter={filter} />),
    });
  },
});
```

Adopters can then set the filter in app config:

```yaml title="app-config.yaml"
app:
  extensions:
    - page:my-plugin:
        config:
          filter:
            spec.type: service
```

## Types

| Type                       | Describes                                                     |
| -------------------------- | ------------------------------------------------------------- |
| `FilterPredicate`          | A whole predicate: a field expression or a logical operator.  |
| `FilterPredicateValue`     | What can appear at a path: a plain value or a value operator. |
| `FilterPredicatePrimitive` | A string, number or boolean.                                  |
| `AnyFilterPredicate`       | A predicate or a plain value, as accepted inside `$contains`. |

For full signatures, see the
[package API reference](https://backstage.io/api/stable/modules/_backstage_filter-predicates.html).
