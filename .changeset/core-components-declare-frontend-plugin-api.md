---
'@backstage/core-components': patch
---

Added `@backstage/frontend-plugin-api` to the dependencies. The type declarations of the package import its `TranslationRef` type, which package managers that don't hoist dependencies, such as pnpm, could not resolve.
