---
'@backstage/cli-module-eslint': patch
---

Fixed `repo lint` failing with strict `node_modules` layouts such as pnpm's isolated linker. The lint workers now receive the `eslint` and `globby` module paths resolved from `@backstage/cli-module-eslint` itself, instead of resolving them from the current working directory inside the worker.

Fixed `package lint` and `repo lint` failing to load the default formatter with strict `node_modules` layouts. The default formatter, including when it is selected with the `friendly` shorthand, is now resolved from `@backstage/cli-module-eslint`, while custom formatter names and paths are left unchanged.
