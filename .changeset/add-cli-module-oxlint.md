---
'@backstage/cli-module-oxlint': patch
---

Added `@backstage/cli-module-oxlint` as an opt-in alternative to ESLint for the Backstage CLI's `package lint` command. Installing the module toggles `package lint` per package: packages with an Oxlint configuration lint with Oxlint, and packages without one keep using the bundled ESLint lint. The module includes native Oxlint configuration for Backstage package roles and Backstage-specific import checks, without changing the ESLint plugin or translating ESLint configuration.

The default `backstage` preset enables correctness checks. The factory deliberately does not enable a test framework such as Jest or Vitest; consumers add the runner's plugin and rules with an override. The optional `strict` preset adds type checking, explained-suppression validation, and restrictions on React and Winston default or namespace imports and non-locale case conversion. The command supports automatic fixes, warning thresholds, and lint reports; warning thresholds apply across the whole run. Generated TypeScript files under `src/**/generated/` must have a blank line after imports, which plain lint reports, and `--fix` also removes their unused imports, so generated OpenAPI code matches the ESLint output. The optional `backstage/notice` rule replaces an empty `//` placeholder comment with the copyright header. `checkstyle` and `junit` reports require a single configuration group; a run with no groups writes an empty report.

Requires Node.js ^24.15 or ^26.13. See the package README for configuration, supported report formats, and adoption guidance.
