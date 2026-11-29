---
'@backstage/plugin-catalog-backend': patch
---

Made sorted `queryEntities` pages after the first much faster on PostgreSQL. The cursor condition now also bounds the sort value on its own, so the ordered scan starts at the cursor instead of at the first value and discarding everything before it. Late pages of small and medium size are 3 to 150 times faster, and no longer get slower the further into the result set they are.
