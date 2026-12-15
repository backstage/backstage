---
'@backstage/filter-predicates': patch
---

Added options to `evaluateFilterPredicate` and `filterPredicateToFilterFunction` for strict comparisons. Set `case: 'strict'` to match strings exactly instead of ignoring letter case, and `coercion: 'strict'` to only match numbers with numbers. The defaults are unchanged.
