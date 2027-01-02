---
'@backstage/cli': patch
'@backstage/cli-module-maintenance': patch
---

Deprecated `backstage-cli repo fix` ahead of its removal. In a workspace, [migrate to Monorepolint](https://backstage.io/docs/tooling/package-metadata/#migrating-from-repo-fix) with `@backstage/monorepolint-rules`. The recommended rules include the checks previously enabled by `--publish`. Run `mrl check --fix` to apply fixes and `mrl check` for read-only checks. The deprecated command still supports standalone packages.
