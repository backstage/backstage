---
'@backstage/frontend-plugin-api': minor
---

Added `usePageTitle`, for customizing the browser's document title of a page or sub-page, and `useNestedPageTitle`, for adding segments for views that a page routes to on its own. Pages and sub-pages created with `PageBlueprint` and `SubPageBlueprint` now contribute their titles to the document title automatically.
