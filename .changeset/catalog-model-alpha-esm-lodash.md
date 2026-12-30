---
'@backstage/catalog-model': patch
---

Fixed importing `@backstage/catalog-model/alpha` from ESM projects in Node, which failed with an error saying that the module `lodash/isEqual` could not be found.
