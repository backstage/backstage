---
'@backstage/plugin-catalog-backend': patch
---

Made sorted `queryEntities` pages after the first much faster on PostgreSQL. The cursor condition now also bounds the sort value on its own, so the ordered scan starts at the cursor instead of at the first value and discarding everything before it. In the measured workloads, late pages of small and medium size were 3 to 150 times faster, and no longer got slower the further into the result set they were. Paging through a large group of entities that share the same sort value can still get slower with depth, since the bound skips earlier sort values but not earlier entities within a tie.
