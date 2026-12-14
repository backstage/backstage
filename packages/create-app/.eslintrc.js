module.exports = require('@backstage/cli-module-eslint/config/factory')(__dirname, {
  ignorePatterns: ['templates/**'],
  rules: {
    'no-console': 0,
  },
});
