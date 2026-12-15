---
'@backstage/cli-module-lint-eslint': patch
'@backstage/cli-module-lint': minor
'@backstage/cli-defaults': patch
---

Split the ESLint implementation of the lint commands out of `@backstage/cli-module-lint` and into a new `@backstage/cli-module-lint-eslint` package, which registers the `package lint` and `repo lint` commands. `@backstage/cli-module-lint` now registers the shared `repo run lint` target instead, so that the modules providing `package lint` implementations no longer need to keep their own copies of the target definition in sync. No action is needed if you rely on `@backstage/cli-defaults`, which now wires the ESLint module; if you install CLI modules individually, depend on `@backstage/cli-module-lint-eslint` for the lint commands alongside `@backstage/cli-module-lint` for the run target.
