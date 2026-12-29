---
'@backstage/cli-module-build': patch
---

Package builds now include the source maps of `.mjs` files, and imports of images and other assets always point to the copied file. Previously, assets could be missing or end up outside of `dist` when imported by an entry point in a subdirectory, such as `src/alpha/index.ts`, or re-exported from another directory.
