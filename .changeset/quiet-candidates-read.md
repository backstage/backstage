---
'@backstage/plugin-catalog-backend-module-unprocessed': minor
---

On catalogs with the new candidate schema, direct deletion of unprocessed entities now returns HTTP 403. Remove entities at their source instead. Pending results exclude non-winning candidates when a live winner exists. Both pending and failed results retain `unprocessed_hash` and omit internal catalog fields.
