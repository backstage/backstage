---
'@backstage/cli-node': patch
---

Added an optional `batch` implementation to `CliRepoRunOptions`, which lets a `repo run` target run many packages in a single process. It is called with the package directories, their script arguments and the forwarded flag values, and reports a pass, fail or decline result for each package through `report`, see the new `CliRepoRunBatchResult` type. Declined packages run their package command as before, as do runs in `--watch` mode, packages whose scripts set environment variables, and selections that do not resolve to a single command variant. With `--success-cache`, cached packages are skipped and passing packages are cached the same way as in a per-package run. A passing package now shows its summary, such as a count of warnings, next to its status.
