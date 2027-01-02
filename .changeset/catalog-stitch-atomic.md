---
'@backstage/plugin-catalog-backend': patch
---

Fixed a race that could leave stale catalog data visible when another worker reclaimed a stitch before the original worker finished publishing it.
