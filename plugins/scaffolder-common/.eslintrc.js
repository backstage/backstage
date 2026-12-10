module.exports = require('@backstage/cli-module-eslint/config/eslint-factory')(__dirname, {
  overrides: [
    {
      files: ['src/schema/openapi/generated/models/*.model.ts'],
      rules: {
        '@typescript-eslint/no-redeclare': 'off',
      },
    },
  ],
});
