---
'@backstage/cli-module-new': patch
---

`new` now stops, reports that it failed to create the package, and exits with a failing exit code when it gets a signal, for example from Ctrl+C, while it installs or lints, rather than carry on and report success.
