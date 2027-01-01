---
'@backstage/plugin-catalog-react': patch
---

The entity list no longer re-runs the total count query when a filter update leaves the backend filter unchanged, such as when starring an entity, or when only the sort order changes. This stops the count in the catalog table title from briefly disappearing.
