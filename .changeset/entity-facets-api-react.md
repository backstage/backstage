---
'@backstage/plugin-catalog-react': minor
---

Added the alpha `useEntityFacet` hook for loading the values of an entity facet, sorted by value the same way on every database. Facets that several components request around the same time are loaded in one catalog request, and facets over the whole catalog are remembered in the browser's local storage, so that they render right away on later page loads while the current values load. Remembered facets belong to the signed-in user: they are only used once that user is confirmed, and are discarded when another user signs in.

The kind, type, owner and other autocomplete pickers now load their facets the same way, so pickers that mount together share one catalog request, and their values are sorted by value rather than in the database's collation order.
