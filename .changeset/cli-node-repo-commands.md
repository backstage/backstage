---
'@backstage/cli-node': patch
---

Added experimental `repo run` targets for package commands. CLI modules can set `repoRun` on `addPackageCommand` to run a command across workspace packages. Toggled variants share a target and keep their own settings. Targets can declare flags and divide worker capacity between packages. Package script arguments and environment assignments are passed to the command. The default concurrency is half the CPU count; use `--concurrency` or `BACKSTAGE_CLI_CONCURRENCY` to change it.

Select packages by name, glob, or path, and use `--since` to limit the initial run to changes. A change to the root `package.json` or a target's shared files selects all packages in scope. `--watch` re-runs affected packages and refreshes the selection when manifests change. Changes to shared files, including the root `yarn.lock`, re-run the selection. A watch session exits with code 1 on interruption if any package failed.

Use `--success-cache` to skip packages that passed and have not changed. The cache accounts for package files, deleted files, dependencies, worker counts, arguments, and environment. It excludes volatile inherited variables; targets can declare variables that affect results. In a terminal, the command shows progress and prints the output of failing packages. Use `--verbose` to stream all package output.

Targets can also declare a `batch` implementation that runs many packages in a single process and reports a pass, fail or decline result for each package. Declined packages, `--watch` runs, packages whose scripts set environment variables, and selections that do not resolve to a single command variant run per package. Packages with a cached success are skipped before the batch, and passing packages are cached in the same way as in a per-package run. A passing package shows its summary, such as a count of warnings, next to its status.
