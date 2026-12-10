---
'@backstage/plugin-techdocs': patch
---

Fixed the TechDocs reader sidebars staying over the content above the docs when that content renders after the docs, such as the entity card waiting for its metadata. The sidebars are now placed again whenever the layout around the docs changes size, not only on scroll or resize.
