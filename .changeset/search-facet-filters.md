---
'@backstage/plugin-search': patch
---

The Kind and Lifecycle filters of the search page now load their values with `useEntityFacet`, so they show remembered values right away and share catalog requests with other facet pickers.
