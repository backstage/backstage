---
'@backstage/cli-module-eslint': patch
---

Added an ESLint configuration factory for the flat config format at `@backstage/cli-module-eslint/config/flat-factory`. Using it is optional, and the `.eslintrc` factory is unchanged. It supports the Backstage options, `rules`, `ignorePatterns`, and `parserOptions`. See the [flat config documentation](https://backstage.io/docs/tooling/cli/build-system#flat-config) for how to switch.
