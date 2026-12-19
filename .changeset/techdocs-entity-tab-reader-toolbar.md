---
'@backstage/plugin-techdocs': minor
---

On the new frontend system, the TechDocs tab on entity pages now matches the standalone reader. It uses the same search bar, shows a "View source" button, and renders TechDocs addons registered at the `Header` location in a toolbar above the documentation. Search results opened from the tab stay within the tab. The `entity-content:techdocs` extension accepts a `withoutSearch` option to hide the search bar, matching the reader page.
