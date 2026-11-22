---
'@backstage/cli-module-build': patch
---

The linting in `package start --check` now supports the ESLint flat config format. Like the `eslint` command, it uses flat config when an `eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file is found in the package directory or one of its parent directories, or when `ESLINT_USE_FLAT_CONFIG=true` is set, and the `.eslintrc` format otherwise.
