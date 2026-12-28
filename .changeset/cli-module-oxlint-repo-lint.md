---
'@backstage/cli-module-oxlint': minor
---

Once any package of the workspace has an Oxlint configuration, the module takes over the existing `repo lint` command and runs the repository with one root-level Oxlint process per group of packages, using Oxlint's nested configuration discovery. The takeover is all-or-nothing: the ESLint flags that the old command accepted are rejected with a pointer at `repo run lint`, and while some packages still lint with ESLint the command reports a clear error instead of mixing engines. The per-package configuration for repository-wide runs is an `oxlint.config.mts` wrapper around the config factory with `nested: true`, which keeps the root-only options out of the discovered configuration and passes them as command line flags instead; a root-level process only discovers the JSON and TypeScript config names on its own.

Plain `repo run lint` runs batch too: packages that all lint with Oxlint are linted by the same root-level process instead of one process per package. Mixed selections, `--watch`, and the success cache keep the per-package behavior, and so do packages that keep their config in a plain JavaScript file or set their own `max-warnings` limit.
