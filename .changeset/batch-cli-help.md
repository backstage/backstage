---
'@backstage/cli-node': patch
'@backstage/cli-module-report-api': patch
---

CLI reports can now request multiple help pages in a single process. Set `isolatedHelp: true` on commands that need their own process, for example when forwarding arguments to a third-party CLI.
