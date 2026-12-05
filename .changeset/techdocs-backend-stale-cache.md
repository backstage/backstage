---
'@backstage/plugin-techdocs-backend': patch
---

Rebuilding a site now also clears the cached copies of files from the previous build, so pages and sources that were removed from the documentation are no longer served from the cache.
