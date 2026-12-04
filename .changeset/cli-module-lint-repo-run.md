---
'@backstage/cli-module-lint': patch
---

Added `lint` as a `backstage-cli repo run` target that runs `package lint` in each package, forwarding `--fix` and `--max-warnings`.
