---
'@backstage/cli-module-maintenance': patch
---

Added an `--engines` flag to `backstage-cli repo fix`, which syncs the `engines` field of all non-private packages with the `engines` field of the root `package.json`. The last `^` range of the `node` engine is widened to an open `>=` range, so that packages accept future Node.js releases while still enforcing the minimum version of each supported release line.
