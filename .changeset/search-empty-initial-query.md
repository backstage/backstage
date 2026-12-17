---
'@backstage/plugin-search-react': patch
---

Leave the search context result `undefined` when skipping the initial empty query, and prevent `SearchResult`, `SearchResultList`, and `SearchResultGroup` from displaying the empty results state before a query has been submitted.
