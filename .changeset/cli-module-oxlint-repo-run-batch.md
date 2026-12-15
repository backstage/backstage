---
'@backstage/cli-module-oxlint': patch
---

`repo run lint` now lints packages with a nested Oxlint config from the repository root, with one Oxlint process per combination of the `--type-aware` and `--type-check` script flags, and reports a result for each package. Packages are batched when their `.oxlintrc.json`, `.oxlintrc.jsonc` or `oxlint.config.mts` sits in the package directory and sets no root-only `options`; all other packages are linted per package as before. `package lint` also accepts `--type-aware` and `--type-check`. See the package README for details.
