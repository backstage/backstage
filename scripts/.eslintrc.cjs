module.exports = {
  extends: [require.resolve('@backstage/cli/config/eslint')],
  rules: {
    'no-console': 0,
  },
  overrides: [
    {
      // The scripts in this folder are tested with Node's built-in test
      // runner rather than Jest, so importing node:test is fine here.
      files: ['*.test.ts'],
      rules: {
        'no-restricted-imports': 0,
      },
    },
  ],
};
