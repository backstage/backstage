---
'@backstage/cli-module-oxlint': patch
---

Added `@backstage/cli-module-oxlint` as an opt-in alternative to ESLint for the Backstage CLI's `package lint` and `repo lint` commands. Installing the module toggles `package lint` per package: packages with an Oxlint configuration lint with Oxlint, and packages without one keep using the bundled ESLint lint. `repo lint` is replaced wholesale, so every package in the repository needs an Oxlint configuration. The module includes native Oxlint configuration for Backstage package roles and Backstage-specific import checks, without changing the ESLint plugin or translating ESLint configuration.

The default `backstage` preset enables correctness checks. The optional `strict` preset adds type checking, explained-suppression validation, and restrictions on React and Winston default or namespace imports and non-locale case conversion. Both commands support automatic fixes, warning thresholds, and lint reports; warning thresholds apply across the whole run, and repository linting honors `--max-warnings` values from package lint scripts. Config groups lint concurrently. Repository linting also supports selecting changed packages with `--since`. Generated TypeScript files under `src/**/generated/` must have a blank line after imports, which plain lint reports, and `--fix` also removes their unused imports, so generated OpenAPI code matches the ESLint output. The optional `backstage/notice` rule replaces an empty `//` placeholder comment with the copyright header. Success-cache flags are accepted for script compatibility but do not enable caching. `checkstyle` and `junit` reports require a single configuration group; a run with no groups writes an empty report. Repository-wide linting fails for packages that have no Oxlint configuration, rather than silently running without the Backstage rules.

`repo run lint` runs `package lint` in every package that lints through the Backstage CLI, with `--fix` and `--max-warnings` forwarded to each package.

Requires Node.js ^24.15 or ^26.13. See the package README for configuration, supported report formats, and adoption guidance.
