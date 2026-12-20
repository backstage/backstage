---
'@backstage/cli-module-test-vitest': patch
---

Added `@backstage/cli-module-test-vitest`, an experimental module that runs the tests of a package with Vitest 5 instead of Jest. A package opts in with a `vitest.config.*` file in its directory, which can use the `createVitestConfig` function from `@backstage/cli-module-test-vitest/config` to get the same defaults as the Jest configuration. All other packages keep using Jest, and `repo run test` runs each package with its own test runner. See the [Vitest Test Module](https://backstage.io/docs/tooling/cli/module-test-vitest) documentation.
