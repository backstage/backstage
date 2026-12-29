---
'@backstage/plugin-search-react': patch
---

`SearchPagination` now defaults its `total` prop from the search context's `numberOfResults` when no explicit `total` is passed, so search pages display the total result count whenever the backend returns one.
