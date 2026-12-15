---
'@backstage/cli-module-build': patch
---

Fixed `backstage-cli package build` so it compiles TypeScript in `.mts` and `.cts` source files. Previously, TypeScript syntax in these files failed the build.
