---
'@backstage/cli-module-build': patch
---

Added an experimental persistent cache for production builds of frontend packages, which makes repeated builds faster. It is off by default, and is enabled by setting the `EXPERIMENTAL_RSPACK_CACHE_DIR` environment variable to the directory to keep the cache in.
