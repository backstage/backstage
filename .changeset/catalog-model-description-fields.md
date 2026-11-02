---
'@backstage/plugin-catalog-backend': minor
---

The `get-catalog-model-description` action now includes the JSON schema of each entity kind, along with the relation fields that generate relations. The action also accepts an optional `query` predicate, using the same predicate syntax as the `query-catalog-entities` action, to narrow the output to specific kinds, relation fields, relations, annotations, labels, or tags.
