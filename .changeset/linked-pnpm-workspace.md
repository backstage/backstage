---
'@backstage/cli-module-build': patch
---

`package start --link` now also accepts a linked workspace that declares its packages in `pnpm-workspace.yaml`, as groundwork for pnpm support. In a Yarn project that file is not read.
