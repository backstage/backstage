module.exports = require('@backstage/cli-module-lint-eslint/config/factory')(__dirname, {
    rules: {
        '@backstage/no-top-level-material-ui-4-imports': 'error',
    },
});
