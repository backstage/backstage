---
'@backstage/cli-module-build': patch
---

Fixed package builds leaving out type declarations when the path of a source file contains the name of an asset type, such as `svgUtils.ts` or a package directory called `geotools`.
