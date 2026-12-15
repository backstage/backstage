module.exports = require('@backstage/cli-module-lint-eslint/config/factory')(__dirname, {
  overrides: [
    {
      files: ['src/schema/openapi/generated/models/*.model.ts'],
      rules: {
        '@typescript-eslint/no-redeclare': 'off',
      },
    },
  ],
});
