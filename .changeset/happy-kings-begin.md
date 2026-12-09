---
'@backstage/eslint-plugin': minor
---

**BREAKING**: The plugin now requires ESLint 8.57.1 or later.

Added support for the ESLint flat config format, which also makes the plugin work with ESLint 9 and 10. Use the new `flat/recommended` config in your `eslint.config.js`:

```js
const backstage = require('@backstage/eslint-plugin');

module.exports = [backstage.configs['flat/recommended']];
```

The `recommended` config for the legacy `.eslintrc` format is unchanged.
