---
'@backstage/plugin-catalog-graph': patch
---

On the new frontend system, the catalog graph page now shows its root entities as a breadcrumb in the plugin header, and the entity crumb links to the first root entity. The page shows a warning when a root entity cannot be found in the catalog or the user does not have access to it, and shows only a short explanation, without the filters and graph, when no root entity is selected.
