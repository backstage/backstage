---
'@backstage/cli-module-eslint': patch
---

Added an ESLint configuration factory for the flat config format at `@backstage/cli-module-eslint/config/flat-factory`. It picks the configuration based on the package role and accepts the same options as the existing `.eslintrc` factory. To use it, replace the `.eslintrc.js` file of a package with an `eslint.config.js` file:

```js
module.exports = require('@backstage/cli-module-eslint/config/flat-factory')(
  __dirname,
);
```

Flat config doesn't read `.eslintignore` files or the configuration in parent directories, so move those patterns into the `ignorePatterns` option and any rules from your root `.eslintrc.js` file into each package. Using flat config is optional, and the `.eslintrc` factory is unchanged.
