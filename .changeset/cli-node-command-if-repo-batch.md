---
'@backstage/cli-node': patch
---

Commands registered with `addCommand` now accept an `if` option, which enables or disables the command based on the package at the current working directory, in the same way that `package` commands already support. Run targets created through `repoRun` can now declare a `batch` implementation that receives the selected package directories and the parsed flag values and runs them in a single process when the selection is uniform, falling back to one process per package otherwise. A new `inspectPackageCommandScript` helper reports what a package script adds to the command it runs, the same classification that the batching uses, and `lintCommandFlags` holds the lint flag definitions that the package command, the repo command and the run target share, and `validateMaxWarnings` checks the shared `--max-warnings` value that both surfaces accept.
