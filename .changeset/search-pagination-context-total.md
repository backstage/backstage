---
'@backstage/plugin-search-react': patch
---

`SearchPagination` now defaults its `total` prop from the search context's `numberOfResults` when no explicit `total` is passed, and keeps the current result range visible alongside the total (for example, `1-25 of 42` and `26-42 of 42`).
