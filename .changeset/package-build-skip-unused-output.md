---
'@backstage/cli-module-build': patch
---

Package builds are now slightly faster for backend and common library packages, as they no longer generate ES module output that is then thrown away.
