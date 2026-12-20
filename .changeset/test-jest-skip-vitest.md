---
'@backstage/cli-module-test-jest': patch
---

When `@backstage/cli-module-test-vitest` is installed, `repo test` skips packages with a `vitest.config.*` file and prints their names. These packages run their tests with Vitest, and `repo run test` tests them.
