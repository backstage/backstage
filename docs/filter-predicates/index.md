---
id: index
title: Filter Predicates
sidebar_label: Overview
description: Express structured filters as data, and evaluate, validate and edit them
---

A _filter predicate_ is a small JSON-based query that describes which values to
match. Because a predicate is plain data, you can write one in app config, send
one over HTTP, store one in a database, or build one in a user interface, and
evaluate it the same way everywhere.

```yaml
filter:
  kind: Component
  spec.type:
    $in: [service, website]
  metadata.tags:
    $contains: java
```

The predicate above matches components of type `service` or `website` that are
tagged with `java`.

## Where Backstage uses filter predicates

Filter predicates appear in many places across Backstage, sometimes under the
name _entity predicate queries_:

- The catalog API accepts a predicate in the `query` of
  [`POST /entities/by-query`](../features/software-catalog/api.md#querying-by-filter-predicate).
- Entity page extensions accept a `filter` in app config to choose which
  entities they appear on. See
  [Entity predicate queries](../features/software-catalog/catalog-customization.md#entity-predicate-queries).
- The scaffolder template list accepts predicates for template groups and for
  hiding templates. See
  [Software Templates configuration](../features/software-templates/configuration.md).
- External access with JSON Web Key Sets can restrict the token claims that
  are accepted. See
  [Service to service auth](../auth/service-to-service-auth.md).
- Frontend extensions, plugins and modules accept an `if` predicate that is
  evaluated against feature flags and permissions. See
  [Extensions](../frontend-system/architecture/20-extensions.md).

## Packages

| Package                              | Use it to                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------- |
| `@backstage/filter-predicates`       | Define the predicate types, evaluate predicates, and validate them in schemas and config. |
| `@backstage/filter-predicates-react` | Show and edit predicates in a React user interface built with Backstage UI.               |

`@backstage/filter-predicates` has no dependency on React and works in both
frontend and backend code.

## Next steps

- [Syntax](./syntax.md): every operator, with examples.
- [Evaluating predicates](./evaluating.md): match values in code, and compare
  strictly for security checks.
- [Validating predicates](./validating.md): accept predicates from users, from
  config and in extension config schemas.
- [Editing predicates in React](./react-editor.md): add a filter editor to your
  plugin.
- [Customizing the editor](./react-customizing.md): add operators, replace parts
  of the editor, or build your own with the headless hook.
- [Editor accessibility](./react-accessibility.md): the keyboard model and
  screen reader announcements.
