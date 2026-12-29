---
'@backstage/catalog-client': patch
---

`catalogApiMock` now correctly handles entity filters with a list of values, such as `{ kind: ['component', 'api'], 'spec.owner': ['team-a', 'team-b'] }`. Previously the other keys of the filter were ignored.
