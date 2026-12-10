module.exports = require('@backstage/cli-module-eslint/config/eslint-factory')(__dirname, {
  ignorePatterns: ['templates/**'],
  rules: {
    'no-console': 0,
  },
});
