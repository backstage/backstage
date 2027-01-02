# @backstage/eslint-plugin

## 0.4.1-next.1

### Patch Changes

- 5e37a17: Added the `require-copyright-header` rule, which requires a copyright header at the top of each file and can add it with `--fix`. It isn't part of the recommended configuration.

## 0.4.1-next.0

### Patch Changes

- f963dc7: The fix for `no-undeclared-imports` now uses pnpm to add and remove dependencies in pnpm workspaces, which it recognizes from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, also for a Backstage installation in a subdirectory of a pnpm workspace. Workspace packages are added with a `workspace:^` range.

## 0.4.0

### Minor Changes

- 17c05fa: **BREAKING**: The plugin now requires ESLint 8.57.1 or later.

  Added support for the ESLint flat config format, which also makes the plugin work with ESLint 9 and 10. Use the new `flat/recommended` config in your `eslint.config.js`:

  ```js
  const backstage = require('@backstage/eslint-plugin');

  module.exports = [backstage.configs['flat/recommended']];
  ```

  The `recommended` config for the legacy `.eslintrc` format is unchanged.

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.

## 0.4.0-next.0

### Minor Changes

- 17c05fa: **BREAKING**: The plugin now requires ESLint 8.57.1 or later.

  Added support for the ESLint flat config format, which also makes the plugin work with ESLint 9 and 10. Use the new `flat/recommended` config in your `eslint.config.js`:

  ```js
  const backstage = require('@backstage/eslint-plugin');

  module.exports = [backstage.configs['flat/recommended']];
  ```

  The `recommended` config for the legacy `.eslintrc` format is unchanged.

## 0.3.4

### Patch Changes

- 1892d2f: chore(deps): bump `minimatch` from 10.2.6 to 11.0.1
- 245d9e3: Internal changes for TypeScript 7 compatibility. The rules work the same as before.

## 0.3.4-next.1

### Patch Changes

- 1892d2f: chore(deps): bump `minimatch` from 10.2.6 to 11.0.1

## 0.3.4-next.0

### Patch Changes

- 245d9e3: Internal changes for TypeScript 7 compatibility. The rules work the same as before.

## 0.3.3

### Patch Changes

- 914101d: The `no-mixed-plugin-imports` rule now also applies when the repository is checked out below a directory whose name starts with a dot, such as `~/.worktrees/my-repo`. Before, it silently reported nothing in such locations, because `includedFiles` was matched only against the absolute file path. Patterns are now matched against the path relative to the package directory as well.

## 0.3.2

### Patch Changes

- 1d026b0: Fixed `visitImports` to return an empty object instead of `undefined` for forward-compatibility with TypeScript 7's stricter return type checking.

## 0.3.2-next.0

### Patch Changes

- 1d026b0: Fixed `visitImports` to return an empty object instead of `undefined` for forward-compatibility with TypeScript 7's stricter return type checking.

## 0.3.1

### Patch Changes

- 5d80f77: Adds a new `@backstage/no-deprecated-bui-tokens` lint rule that warns when a deprecated `@backstage/ui` CSS token is referenced in a JavaScript or TypeScript file (including CSS-in-JS patterns and template literals). The rule is included in the `recommended` config, so plugin authors using `plugin:@backstage/recommended` will receive warnings automatically when using tokens that have been superseded by the new semantic color families. Note that plain CSS and CSS module files are outside ESLint's scope and are not covered by this rule.

## 0.3.1-next.0

### Patch Changes

- 5d80f77: Adds a new `@backstage/no-deprecated-bui-tokens` lint rule that warns when a deprecated `@backstage/ui` CSS token is referenced in a JavaScript or TypeScript file (including CSS-in-JS patterns and template literals). The rule is included in the `recommended` config, so plugin authors using `plugin:@backstage/recommended` will receive warnings automatically when using tokens that have been superseded by the new semantic color families. Note that plain CSS and CSS module files are outside ESLint's scope and are not covered by this rule.

## 0.3.0

### Minor Changes

- ab1cdbb: Added a new `no-self-package-imports` lint rule, enabled as `error` in the recommended config, that reports when a package imports itself by its own name instead of using a relative path. This pattern causes circular initialization errors in bundled ESM and with `jest.requireActual`.

## 0.3.0-next.0

### Minor Changes

- ab1cdbb: Added a new `no-self-package-imports` lint rule, enabled as `error` in the recommended config, that reports when a package imports itself by its own name instead of using a relative path. This pattern causes circular initialization errors in bundled ESM and with `jest.requireActual`.

## 0.2.3

### Patch Changes

- df43b0e: Fixed `no-mixed-plugin-imports` rule to return `null` from non-fixable suggestion handlers and added an explicit `SuggestionReportDescriptor[]` type annotation, matching the stricter type checking in TypeScript 6.0.

## 0.2.3-next.0

### Patch Changes

- df43b0e: Fixed `no-mixed-plugin-imports` rule to return `null` from non-fixable suggestion handlers and added an explicit `SuggestionReportDescriptor[]` type annotation, matching the stricter type checking in TypeScript 6.0.

## 0.2.2

### Patch Changes

- 6738cf0: build(deps): bump `minimatch` from 9.0.5 to 10.2.1

## 0.2.2-next.0

### Patch Changes

- 6738cf0: build(deps): bump `minimatch` from 9.0.5 to 10.2.1

## 0.2.1

### Patch Changes

- 7455dae: Use node prefix on native imports

## 0.2.1-next.0

### Patch Changes

- 7455dae: Use node prefix on native imports

## 0.2.0

### Minor Changes

- 926389b: Added `@backstage/no-ui-css-imports-in-non-frontend` rule, which ensures that CSS from `@backstage/ui` is not imported outside of the frontend app.

## 0.2.0-next.0

### Minor Changes

- 926389b: Added `@backstage/no-ui-css-imports-in-non-frontend` rule, which ensures that CSS from `@backstage/ui` is not imported outside of the frontend app.

## 0.1.12

### Patch Changes

- 5e98e61: Minor doc updates
- a1dae71: Allow frontend plugin to import from another frontend plugin with same plugin id.

  This prevents the ESLint rule from incorrectly flagging these imports in the new frontend system
  where plugin override requires cross-plugin imports.

## 0.1.11

### Patch Changes

- 098ef95: Fix custom rules package scanning performance.
- 063b2d3: Added new eslint rule to restrict mixed plugin imports.

  New rule `@backstage/no-mixed-plugin-imports` disallows mixed imports between plugins that are mixing
  the backstage architecture. This rule forces that:

  - No imports from frontend plugins to backend plugins or other frontend plugins.
  - No imports from backend plugins to frontend plugins or other backend plugins.
  - No imports from common plugins to frontend or backend plugins.

  The current recommended configuration is giving a warning for mixed imports. This is to be changed in
  the future to an error so please adjust your workspace accordingly.

## 0.1.11-next.0

### Patch Changes

- 098ef95: Fix custom rules package scanning performance.

## 0.1.10

### Patch Changes

- b1c2a2d: Exclude `@material-ui/data-grid`
- 63963f6: Internal refactor to deal with `estree` upgrade

## 0.1.10-next.1

### Patch Changes

- b1c2a2d: Exclude `@material-ui/data-grid`

## 0.1.10-next.0

### Patch Changes

- 63963f6: Internal refactor to deal with `estree` upgrade

## 0.1.9

### Patch Changes

- 08895e3: Added support for linting dependencies on workspace packages with the `backstage.inline` flag.

## 0.1.9-next.0

### Patch Changes

- 08895e3: Added support for linting dependencies on workspace packages with the `backstage.inline` flag.

## 0.1.8

### Patch Changes

- 65ec043: add some `pickers` fixes

## 0.1.7

### Patch Changes

- 9ef572d: fix lint rule fixer for more than one `Component + Prop`
- 3a7eee7: eslint autofix for mui ThemeProvider
- d55828d: add fixer logic for import aliases

## 0.1.7-next.0

### Patch Changes

- 9ef572d: fix lint rule fixer for more than one `Component + Prop`
- 3a7eee7: eslint autofix for mui ThemeProvider

## 0.1.6

### Patch Changes

- 999224f: Bump dependency `minimatch` to v9

## 0.1.6-next.0

### Patch Changes

- 999224f: Bump dependency `minimatch` to v9

## 0.1.5

### Patch Changes

- 995d280: Added new `@backstage/no-top-level-material-ui-4-imports` rule that forbids top level imports from Material UI v4 packages

## 0.1.5-next.0

### Patch Changes

- 995d280: Added new `@backstage/no-top-level-material-ui-4-imports` rule that forbids top level imports from Material UI v4 packages

## 0.1.4

### Patch Changes

- 107dc46: The `no-undeclared-imports` rule will now prefer using version queries that already exist en the repo for the same dependency type when installing new packages.

## 0.1.4-next.0

### Patch Changes

- 107dc46ab1: The `no-undeclared-imports` rule will now prefer using version queries that already exist en the repo for the same dependency type when installing new packages.

## 0.1.3

### Patch Changes

- 911c25de59c: Add support for auto-fixing missing imports detected by the `no-undeclared-imports` rule.

## 0.1.3-next.0

### Patch Changes

- 911c25de59c: Add support for auto-fixing missing imports detected by the `no-undeclared-imports` rule.

## 0.1.2

### Patch Changes

- a061c466d66: Fixing a bug that we should check internal dependencies too

## 0.1.2-next.0

### Patch Changes

- a061c466d6: Fixing a bug that we should check internal dependencies too

## 0.1.0

### Minor Changes

- 179d301518: Added a new ESLint plugin with common rules for Backstage projects. See the [README](https://github.com/import-js/eslint-plugin-import/blob/main/packages/eslint-plugin/README.md) for more details.

## 0.1.0-next.0

### Minor Changes

- 179d301518: Added a new ESLint plugin with common rules for Backstage projects. See the [README](https://github.com/import-js/eslint-plugin-import/blob/main/packages/eslint-plugin/README.md) for more details.
