---
'@backstage/plugin-catalog-backend': patch
---

Made the total item count of sorted `queryEntities` requests faster when sorting by `metadata.name`, `metadata.namespace`, `metadata.uid` or `kind`. Every entity has a value for these fields, so the count no longer checks each matching entity for the sort field. In measurements on PostgreSQL, counts were 2 to 4 times faster, with the same totals.
