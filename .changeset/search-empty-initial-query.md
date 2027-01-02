---
'@backstage/plugin-search-react': patch
---

Skip the empty results message before the first query while keeping result group headings and links visible. Custom components that call `useSearch()` directly should handle `result.value` being `undefined` before a query runs, even when `result.loading` is `false`. A completed query with no matches still returns an empty results array.
