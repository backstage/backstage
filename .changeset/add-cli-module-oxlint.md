---
'@backstage/cli-module-oxlint': patch
---

Added `@backstage/cli-module-oxlint` as an opt-in alternative to ESLint for the Backstage CLI's `package lint` command. Installing the module toggles `package lint` per package: packages with an Oxlint configuration lint with Oxlint, and packages without one keep using the bundled ESLint lint. The module includes native Oxlint configuration for Backstage package roles and Backstage-specific import checks, without changing the ESLint plugin or translating ESLint configuration.

The default `backstage` preset enables correctness checks. The factory deliberately does not enable a test framework such as Jest or Vitest; consumers add the runner's plugin and rules with an override. The Backstage import checks are consumed directly from `@backstage/eslint-plugin` as an Oxlint JavaScript plugin, so ESLint itself is never loaded; the JavaScript plugin host is in alpha. The optional `strict` preset adds type-aware linting and type checking through `oxlint-tsgolint`, and restrictions on React and Winston default or namespace imports and non-locale case conversion. Generated TypeScript files under `src/**/generated/` must have a blank line after imports; plain lint reports the lint error and `--fix` also removes their unused imports. The factory loads `eslint-plugin-notice` as the `notice` plugin so packages can opt into a copyright header check with `notice/notice`; the rule is off by default. Reports stream straight from Oxlint in its default format; use `repo run lint` to lint every package in its own process.

Requires Node.js ^24.15 or ^26.13. See the package README for configuration and adoption guidance.
