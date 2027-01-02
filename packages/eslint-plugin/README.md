# @backstage/eslint-plugin

A collection of ESLint rules useful to Backstage projects.

## Usage

This ESLint plugin is part of the default lint configuration provided by the [Backstage CLI](https://www.npmjs.com/package/@backstage/cli), so you generally do not need to install it manually.

If you do wish to install this plugin manually, start by adding it as a development dependency to your project. The plugin requires ESLint 8.57.1 or later.

```sh
yarn add --dev @backstage/eslint-plugin
```

Then add it to your ESLint configuration. The plugin supports both the flat config format and the legacy `.eslintrc` format.

### Flat config

In your `eslint.config.js`, add the `flat/recommended` config:

```js
const backstage = require('@backstage/eslint-plugin');

module.exports = [backstage.configs['flat/recommended']];
```

Alternatively, if you want to enable individual rules manually, register the plugin with the `@backstage` prefix:

```js
const backstage = require('@backstage/eslint-plugin');

module.exports = [
  {
    plugins: {
      '@backstage': backstage,
    },
    rules: {
      '@backstage/no-forbidden-package-imports': 'error',
    },
  },
];
```

### Legacy config

In your `.eslintrc.js`, extend the `recommended` config:

```js
extends: [
  'plugin:@backstage/recommended',
],
```

Alternatively, if you want to install in individual rules manually:

```js
plugins: [
  '@backstage',
],
rules: {
  '@backstage/no-forbidden-package-imports': 'error',
}
```

## Rules

The following rules are provided by this plugin:

| Rule                                                                                                | Description                                                                                                              |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [@backstage/no-forbidden-package-imports](./docs/rules/no-forbidden-package-imports.md)             | Disallow internal monorepo imports from package subpaths that are not exported.                                          |
| [@backstage/no-relative-monorepo-imports](./docs/rules/no-relative-monorepo-imports.md)             | Forbid relative imports that reach outside of the package in a monorepo.                                                 |
| [@backstage/no-undeclared-imports](./docs/rules/no-undeclared-imports.md)                           | Forbid imports of external packages that have not been declared in the appropriate dependencies field in `package.json`. |
| [@backstage/no-top-level-material-ui-4-imports](./docs/rules/no-top-level-material-ui-4-imports.md) | Forbid top level import from Material UI v4 packages.                                                                    |
| [@backstage/no-mixed-plugin-imports](./docs/rules/no-mixed-plugin-imports.md)                       | Disallow mixed plugin imports.                                                                                           |
| [@backstage/no-ui-css-imports-in-non-frontend](./docs/rules/no-ui-css-imports-in-non-frontend.md)   | Ensure that only packages with the `frontend` role can import CSS files from `@backstage/ui`.                            |
| [@backstage/no-self-package-imports](./docs/rules/no-self-package-imports.md)                       | Disallow packages from importing themselves by name.                                                                     |
| [@backstage/no-deprecated-bui-tokens](./docs/rules/no-deprecated-bui-tokens.md)                     | Warn about deprecated `@backstage/ui` tokens, also in imported CSS files.                                                |
| [@backstage/no-unknown-bui-tokens](./docs/rules/no-unknown-bui-tokens.md)                           | Disallow `@backstage/ui` tokens that the installed version doesn't define, also in imported CSS files.                   |
| [@backstage/require-copyright-header](./docs/rules/require-copyright-header.md)                     | Require a copyright header at the top of each file. Not part of the recommended configuration.                           |
