---
'@backstage/catalog-client': patch
---

Fixed `InMemoryCatalogClient`, and therefore `catalogApiMock`, so that entity filters with a list of values, such as `{ kind: ['component', 'api'], 'spec.owner': ['team-a', 'team-b'] }`, match an entity that has any of the values for every key in the filter. Previously the other keys of the filter were ignored.
