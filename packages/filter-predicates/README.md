# @backstage/filter-predicates

Contains types and implementations related to the concept of
[filter predicate expressions](https://backstage.io/docs/filter-predicates/).

These allow you to uniformly express filters, including logical operators and
advanced matchers, for filtering through structured data.

Example:

```json
{
  "filter": {
    "kind": "Component",
    "spec.type": { "$in": ["service", "website"] }
  }
}
```

## Evaluating predicates

Use `evaluateFilterPredicate` to check a single value, or
`filterPredicateToFilterFunction` to get a function you can pass to
`Array.prototype.filter`.

By default, strings are compared without regard to letter case, and numbers are
compared with other values by their string forms. When matching values that
must match exactly, such as identifiers in security checks, pass options that
make the comparisons strict:

```ts
const allowed = evaluateFilterPredicate(predicate, value, {
  case: 'strict',
  coercion: 'strict',
});
```

These options are set by the code that evaluates the predicate, not by the
predicate itself, so whoever writes the predicate, for example in app config,
can't change how it's compared.

## Documentation

- [Filter predicates overview](https://backstage.io/docs/filter-predicates/)
- [Syntax reference](https://backstage.io/docs/filter-predicates/syntax)
- [Evaluating predicates](https://backstage.io/docs/filter-predicates/evaluating)
- [Validating predicates](https://backstage.io/docs/filter-predicates/validating)
