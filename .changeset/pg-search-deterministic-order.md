---
'@backstage/plugin-search-backend-module-pg': patch
---

Added a deterministic tie-breaker to PostgreSQL search result ordering so documents with the same relevance rank (and unfiltered queries without a search term) no longer shift, duplicate, or disappear across pages.
