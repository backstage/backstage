---
'@backstage/cli-module-lint': patch
---

Fixed `repo lint` failing with strict `node_modules` layouts such as pnpm's isolated linker. The lint workers now receive the `eslint` and `globby` module paths resolved from `@backstage/cli-module-lint` itself, instead of resolving them from the current working directory inside the worker.

Fixed `package lint` and `repo lint` failing to load the default formatter with strict `node_modules` layouts. The default formatter is now resolved from `@backstage/cli-module-lint`, while custom formatter names and paths are left unchanged.
