---
'@backstage/cli-module-maintenance': patch
---

Deprecated `backstage-cli repo fix`. In a workspace, [configure Monorepolint](https://backstage.io/docs/tooling/package-metadata/#metadata-for-published-packages) with `@backstage/monorepolint-rules`. Set `publish` to match whether you used `--publish`. Run `mrl check --fix` to apply fixes and `mrl check` for read-only checks. The deprecated command still supports standalone packages.
