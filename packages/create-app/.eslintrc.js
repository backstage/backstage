module.exports = require('@backstage/cli-module-lint-eslint/config/factory')(__dirname, {
  ignorePatterns: ['templates/**'],
  rules: {
    'no-console': 0,
  },
});
