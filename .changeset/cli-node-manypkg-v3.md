---
'@backstage/cli-node': patch
---

Updated the `@manypkg/get-packages` dependency to version 3. As part of this, `PackageGraph.fromPackages` now accepts `BackstagePackage[]` instead of the `Package` type from `@manypkg/get-packages`. `BackstagePackage` describes only the properties the package graph actually uses, so code that passed `@manypkg/get-packages` packages directly continues to work, but the dependency's types are no longer part of the public API surface.
