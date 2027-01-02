# @backstage/cli-module-oxlint

## 0.2.0-next.1

### Minor Changes

- 5e37a17: **BREAKING**: The Oxlint configuration factory no longer loads `eslint-plugin-notice`, which is unmaintained. If you enabled `notice/notice`, use `backstage/require-copyright-header` instead, and set its `header` option to the full header comment, with `{{year}}` as the year.

### Patch Changes

- 4c3b813: Fixed type-aware linting failing when dependencies aren't hoisted, as with a strict pnpm install.
- Updated dependencies
  - @backstage/eslint-plugin@0.4.1-next.1

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0
  - @backstage/cli@0.37.1-next.0
  - @backstage/eslint-plugin@0.4.1-next.0

## 0.1.1

### Patch Changes

- 27c6086: Added `@backstage/cli-module-oxlint` as an opt-in alternative to ESLint for the Backstage CLI's `package lint` command. Installing the module toggles `package lint` per package: packages with an Oxlint configuration lint with Oxlint, and packages without one keep using the bundled ESLint lint. The module includes native Oxlint configuration for Backstage package roles and Backstage-specific import checks, without changing the ESLint plugin or translating ESLint configuration.

  The default `backstage` preset mirrors the ESLint factory shipped with the Backstage CLI, so a package switching lint engines keeps the same enforcement; the known differences are listed in the package README. Every preset lints type-aware and reports TypeScript diagnostics through `oxlint-tsgolint`. The factory deliberately does not enable a test framework such as Jest or Vitest; consumers add the runner's plugin and rules with an override. The Backstage import checks are consumed directly from `@backstage/eslint-plugin` as an Oxlint JavaScript plugin, so ESLint itself is never loaded; the JavaScript plugin host is in alpha. The optional `strict` preset goes beyond the ESLint factory: it enables nearly every Oxlint rule that the Backstage monorepo already follows or that solves real bugs, adds `jsdoc` tag-hygiene checks that keep TSDoc and API reports well-formed, and restricts React and Winston default or namespace imports and non-locale case conversion. Generated TypeScript files under `src/**/generated/` must have a blank line after imports; plain lint reports the lint error and `--fix` also removes their unused imports. The factory loads `eslint-plugin-notice` as the `notice` plugin so packages can opt into a copyright header check with `notice/notice`; the rule is off by default. Reports stream straight from Oxlint in its default format; use `repo run lint` to lint every package in its own process.

  Requires Node.js ^24.15 or ^26.13. See the package README for configuration and adoption guidance.

- 23be6d3: CLI modules can register a `backstage-cli repo run` target directly, separately from any command, which makes it possible to share one target between several implementations of the same command. The `lint` target is registered once by `@backstage/cli-module-lint` this way, instead of being duplicated in every module that provides a `package lint` command, so its definition no longer needs to be kept in sync by hand. The command graph also treats re-registration of a command by the same module as a no-op rather than an error, which makes module aliasing and duplicated module copies from dependency resolution safe.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/eslint-plugin@0.4.0
