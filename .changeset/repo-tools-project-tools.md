---
'@backstage/repo-tools': patch
---

Commands now load Prettier and TypeDoc from the project root. They also load TypeScript from the project root, except for `api-reports`, which uses its own compiler. If a command needs a project installation of TypeScript or TypeDoc and it isn't installed there, it now fails with an error that tells you to add it to your root `package.json`. Prettier is still optional, and formatting is skipped when it isn't installed. A warning is printed if the installed version is outside the supported range, which is `>=5.0.0` for TypeScript, `^2.8.1 || ^3.8.1` for Prettier and `^0.28.0` for TypeDoc. The `@microsoft/api-extractor-model`, `@microsoft/tsdoc` and `@microsoft/tsdoc-config` packages are no longer peer dependencies.
