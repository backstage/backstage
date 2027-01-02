---
id: syntax
title: Filter Predicate Syntax
sidebar_label: Syntax
description: Reference for every filter predicate operator, with JSON and YAML examples
---

The filter predicate syntax is loosely inspired by the
[MongoDB query syntax](https://www.mongodb.com/docs/manual/tutorial/query-documents/).
It behaves in roughly the same way, with a smaller set of operators.

The examples on this page match against catalog entities, but a predicate can
match any JSON-like value.

## Field expressions

The simplest predicate is an object whose keys are dot-separated paths into the
value, and whose values are what to match at each path. Every entry must match.

```yaml
kind: Component
spec.type: service
```

```json
{ "kind": "Component", "spec.type": "service" }
```

By default, strings are compared without regard to letter case, and a number
matches a string with the same text, so `2` matches `"2"`. Code that evaluates a
predicate can make these comparisons strict. See
[Evaluating predicates](./evaluating.md#strict-comparisons).

A key that contains dots, such as an annotation, can be written as part of the
path:

```yaml
metadata.annotations.backstage.io/techdocs-ref:
  $exists: true
```

Paths don't reach into arrays. To match items in an array, use
[`$contains`](#contains).

## Operators at a glance

| Operator                   | Kind    | Matches when                                                       |
| -------------------------- | ------- | ------------------------------------------------------------------ |
| [`$all`](#all)             | Logical | Every predicate in the list matches.                               |
| [`$any`](#any)             | Logical | At least one predicate in the list matches.                        |
| [`$not`](#not)             | Logical | The predicate does not match.                                      |
| [`$exists`](#exists)       | Value   | The path has a value (`true`) or has no value (`false`).           |
| [`$in`](#in)               | Value   | The value equals any value in the list.                            |
| [`$hasPrefix`](#hasprefix) | Value   | The value is a string that starts with the given text.             |
| [`$contains`](#contains)   | Value   | The value is an array with at least one item matching a predicate. |

Logical operators take the place of a whole predicate. Value operators take the
place of a value in a field expression.

## Logical operators

A logical operator must be the only key in its object. To combine a logical
operator with field expressions, wrap them all in `$all`.

### `$all`

Matches when every predicate in the list matches.

```yaml
$all:
  - kind: Component
  - $any:
      - spec.type: service
      - spec.type: website
```

```json
{
  "$all": [
    { "kind": "Component" },
    { "$any": [{ "spec.type": "service" }, { "spec.type": "website" }] }
  ]
}
```

### `$any`

Matches when at least one predicate in the list matches.

```yaml
$any:
  - kind: API
  - spec.type: library
```

```json
{ "$any": [{ "kind": "API" }, { "spec.type": "library" }] }
```

### `$not`

Matches when the predicate does not match.

```yaml
$not:
  spec.lifecycle: experimental
```

```json
{ "$not": { "spec.lifecycle": "experimental" } }
```

## Value operators

### `$exists`

With `true`, matches when the path has a value. With `false`, matches when it
has none.

```yaml
spec.owner:
  $exists: true
```

```json
{ "spec.owner": { "$exists": true } }
```

### `$in`

Matches when the value equals any value in the list.

```yaml
spec.type:
  $in: [service, website]
```

```json
{ "spec.type": { "$in": ["service", "website"] } }
```

### `$hasPrefix`

Matches when the value is a string that starts with the given text.

```yaml
metadata.annotations.github.com/project-slug:
  $hasPrefix: backstage/
```

```json
{
  "metadata.annotations.github.com/project-slug": { "$hasPrefix": "backstage/" }
}
```

### `$contains`

Matches when the value is an array and at least one item matches the given
predicate. The predicate can be a plain value:

```yaml
metadata.tags:
  $contains: java
```

```json
{ "metadata.tags": { "$contains": "java" } }
```

Or a full predicate, which is evaluated against each item. This is how you
match arrays of objects, such as relations:

```yaml
relations:
  $contains:
    type: ownedBy
    targetRef: group:default/platform
```

```json
{
  "relations": {
    "$contains": { "type": "ownedBy", "targetRef": "group:default/platform" }
  }
}
```

To match an array that contains several values, combine `$contains` with
`$all`:

```yaml
$all:
  - metadata.tags:
      $contains: java
  - metadata.tags:
      $contains: spring
```

## Unknown operators

A key that starts with `$` and isn't listed on this page is an unknown
operator. [Validation](./validating.md) rejects unknown operators. If code
evaluates a predicate without validating it first, an unknown operator never
matches.
