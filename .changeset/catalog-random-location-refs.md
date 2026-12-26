---
'@backstage/plugin-catalog-backend': patch
---

Newly registered locations now get a random name for their generated `Location` entity, instead of one derived from the target URL. A location keeps its name when its target is updated, so a new location registered at the old target no longer collides with it. Existing locations keep their current names.
