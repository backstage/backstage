---
'@backstage/cli-module-migrate': patch
---

`migrate package-lint-configs` now finds Prettier when only the project root declares it, also when dependencies aren't hoisted or the command runs in a package directory.
