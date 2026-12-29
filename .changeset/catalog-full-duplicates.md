---
'@backstage/plugin-catalog-backend': patch
---

Fixed a bug where duplicate entity references with conflicting location keys in a full provider mutation could cause the catalog to lose ownership or delete descendants. The catalog now prefers the stored key when supplied, otherwise the first non-empty key, and uses the last definition with that key.
