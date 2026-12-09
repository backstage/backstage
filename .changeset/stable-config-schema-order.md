---
'@backstage/config-loader': patch
---

Collected config schemas are now returned sorted by package name and path, rather than in the order the concurrent package traversal happened to finish. This makes outputs derived from them, such as the `.config-schema.json` file in app bundles, reproducible between builds.
