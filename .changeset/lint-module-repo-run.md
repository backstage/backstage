---
'@backstage/cli-module-lint': patch
---

The lint module's `package lint` command can now be run across the repository with the new `backstage-cli repo run lint` target. Each package that lints through the Backstage CLI runs `package lint` in its own process, so a repository can adopt a per-package lint engine without changing its lint scripts. The existing `repo lint` and `package lint` commands are unchanged.
