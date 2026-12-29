---
'@backstage/plugin-catalog-backend': patch
---

Fixed a stale `backstage.io/orphan` annotation when `catalog.orphanStrategy` is `keep`. The catalog now updates the annotation when a parent stops or resumes referencing a child, even if processing the child repeatedly fails with the same error.
