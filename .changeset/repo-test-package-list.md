---
'@backstage/cli-module-test-jest': patch
---

`repo test` now finds the packages to test in the same way as the other `repo` commands, as groundwork for pnpm support. Workspace patterns that start with `!` leave packages out, `node_modules` directories are not searched, and a workspace package without a `name` fails the command, as it does for `repo lint` and `repo build`.
