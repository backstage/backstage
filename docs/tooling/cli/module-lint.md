> For the complete documentation index, see [llms.txt](/llms.txt)

# Lint Module

> CLI commands for linting Backstage packages.

The lint module (`@backstage/cli-module-lint`) owns the shared `repo run lint`
target. The ESLint module (`@backstage/cli-module-eslint`) registers the
`package lint` and `repo lint` commands, and the Oxlint module
(`@backstage/cli-module-oxlint`) can take over `package lint` per package.
Defining the run target separately from the commands keeps the engines from
having to keep target definitions in sync, and keeps room for a different
default engine in the future without changing the module wiring for adopters.
For more on the linting setup, see the build system
[linting](https://backstage.io/docs/tooling/cli/build-system.md#linting) section.

## package lint

Lint a package. In addition to the default `eslint` behavior, this command will
include TypeScript files, treat warnings as errors, and default to linting the
entire directory if no specific files are listed.

Both the `.eslintrc` and the flat config formats are supported. Like the
`eslint` command, `package lint` uses flat config if it finds an
`eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file in the
package directory or one of its parent directories, or if the
`ESLINT_USE_FLAT_CONFIG` environment variable is set to `true`. With flat
config, the `files` patterns in your config decide which files are linted. The
`repo lint` and `repo list-deprecations` commands and the linting in
`package start --check` pick the config format for each package in the same way.

```text
Usage: backstage-cli package lint [options]

Lint a package

Options:
  --format <format>        Lint report output format (default: "eslint-formatter-friendly")
  --fix                    Attempt to automatically fix violations
  --max-warnings <number>  Fail if more than this number of warnings. -1 allows warnings. (default: -1)
```

## repo lint

Lint all packages in the project.

```text
Usage: backstage-cli repo lint [options]

Lint all packages in the project

Options:
  --format <format>           Lint report output format (default: "eslint-formatter-friendly")
  --since <ref>               Only lint packages that changed since the specified ref
  --success-cache             Enable success caching, which skips running lint for unchanged packages that were successful in the previous run
  --success-cache-dir <path>  Set the success cache location, (default: node_modules/.cache/backstage-cli)
  --fix                       Attempt to automatically fix violations
```

## repo run lint

This command is experimental. It is hidden from the help output, but can still be used.

Run `package lint` for every selected package in the repository, one process
per package. It is a target of `repo run`, so the same options apply as for
other targets, including `--since` and `--success-cache`. Only packages whose
`lint` script invokes `backstage-cli package lint` are included. The
`--output-file` and `--format` flags are not available for this target,
because each package lints in its own process and produces its own report in
its engine's native format. Use `package lint` directly for a single report.

If another CLI module provides a different engine for `package lint`, that
engine lints the packages that enable it and the remaining packages use the
bundled ESLint lint, so a repository can adopt Oxlint package by package.

```sh title="Lint all packages that lint with the Backstage CLI"
yarn backstage-cli repo run lint
```

```sh title="Lint only changed packages"
yarn backstage-cli repo run lint --since origin/master --success-cache
```

Only the passed packages and their local dependents are linted with `--since`.
The root package is included when the root manifest or lockfile change.
