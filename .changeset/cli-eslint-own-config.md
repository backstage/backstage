---
'@backstage/cli': patch
---

The ESLint configuration created by `@backstage/cli/config/eslint-factory` no longer depends on `@spotify/eslint-config-base`, `@spotify/eslint-config-typescript` and `@spotify/eslint-config-react`, which are no longer maintained. Their rules are now part of `@backstage/cli`, with the same configuration. Six rules that no longer exist in ESLint 9, typescript-eslint 8 or eslint-plugin-react are left out; the resulting configuration already turned all of them off. If a config of your own extends one of these packages directly, add the package to your own dependencies.
