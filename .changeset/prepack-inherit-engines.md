---
'@backstage/cli-module-build': patch
---

When packing a package for publishing, packages that run on Node.js and don't declare an `engines` field now inherit it from the workspace root `package.json`, if the root has one. Frontend packages don't inherit it, and a package can opt out by setting `engines` to an empty object. If the range with the highest major version in the `node` engine is a caret range, it's widened to an open-ended range, so that published packages accept future Node.js releases while still enforcing the minimum version of each supported release line.
