---
'@backstage/plugin-catalog-backend': patch
---

Made sorted `queryEntities` pages of more than 100 entities faster on PostgreSQL when the filter has an `$in` list of 10 to 99 values inside an `$any` or a `$not`, such as the claims of a conditional permission policy. Such lists are now matched against a hash in each per-row check, as they already were on smaller pages. In measurements, deep sorted pages with 40 claims went from 9.5 s to 3.2 s, and pages of 500 entities from about 1 s to under 0.5 s. Unsorted queries are unchanged.
