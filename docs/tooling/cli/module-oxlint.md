---
id: module-oxlint
title: Oxlint Module
description: Oxlint-powered linting for Backstage packages.
---

The Oxlint module (`@backstage/cli-module-oxlint`) provides an Oxlint-backed
`package lint` and, once the workspace contains Oxlint configurations, an
Oxlint-backed `repo lint`, for projects that want to migrate away from
ESLint. The module requires Node.js ^24.15 or ^26.13. For more on the
linting setup, see the
[Oxlint](./02-build-system.md#oxlint-experimental) section in the build
system documentation and the package README.

Installing the module does not change linting until a package opts in. A
package with an Oxlint configuration file, such as `.oxlintrc.js`, discovered
from the package directory upward, lints with Oxlint. Packages without one
use the bundled ESLint lint, so existing projects keep working unchanged.
Note that configuration discovery stops at the repository root, so a
repository-level `.oxlintrc.js` makes every package lint with Oxlint.

## package lint

Lint a package with Oxlint.

```text
Usage: backstage-cli package lint [directories...]

Options:
  --fix                    Attempt to automatically fix violations
  --max-warnings <number>  Fail if more than this number of warnings are reported. -1 allows warnings.
```

Oxlint prints its own default report; findings are not merged into a
repository-wide report. Use `repo run lint` to lint every package, or `repo
lint` to lint the repository once the migration is complete.

Across the repository, `repo run lint` runs each package's `package lint`
in its own process, so each package uses the engine its own configuration
selects. When every selected package resolves to the Oxlint implementation
in a plain run, the module lints them all with one root-level Oxlint
process per group of packages instead; mixed selections, `--watch`, and
the success cache keep
the per-package behavior. The module itself registers `package lint` with
the same `repo run lint` target as the bundled ESLint lint. See
[repo run lint](./module-lint.md#repo-run-lint).

## repo lint

Once any package of the workspace has an Oxlint configuration, the module
takes over the `repo lint` command and runs one root-level Oxlint process
per group of packages, grouped by their effective lint options, using
Oxlint's nested configuration discovery. A root-level Oxlint config has
the same effect, since configuration discovery walks up from the package
directories: the workspace flips to the takeover as soon as the root
config appears. The command also includes packages that have an
Oxlint configuration but no `lint` script; `repo run lint` never selects
those. The command is strict: it errors when packages with a `lint`
script do not lint with Oxlint, or lint with settings that a repository-
level run cannot reproduce, and points at `repo run lint` for those. The
per-package configuration for this command is an `oxlint.config.mts`
wrapper that calls the factory with `nested: true`, which keeps the
root-only options out of the discovered config; see the package
README for the template and for the one option that a root-level run
cannot pass on (`respectEslintDisableDirectives`, enabled by the `strict`
preset: root-level runs report unused disable directives but do not honor
`eslint-disable` comments like a package-local run does).

A root-level Oxlint process only discovers the JSON and TypeScript
config names on its own: `.oxlintrc.json`, `.oxlintrc.jsonc`,
`oxlint.config.ts` and `oxlint.config.mts`. The plain JavaScript names —
`.oxlintrc.js`, `.oxlintrc.cjs`, `oxlint.config.js`, `oxlint.config.cjs` —
only take effect in runs that pass the config explicitly, which is how
`package lint` runs a package; `repo run lint` dispatches them per package
and `repo lint` fails the run with a pointer to `repo run lint`. A
hand-written config that declares the root-only options inline can never
be nested-safe either, whatever its name. Convert both to an
`oxlint.config.mts` wrapper with `nested: true` to join the
repository-wide runs. A config that extends a nested-safe config resolves
as a legacy config too, without type-aware flags; call the factory with
`nested: true` in the config file of each package instead of extending a
shared one.

A config that the resolver cannot load fails loudly with the reason, in
`package lint` and in the errors of the repository-wide commands; the
factory-generated formats always load. The config must sit in the package
directory itself: Oxlint discovers configs per linted file, while the CLI
resolves them from the package root, so a config nested deeper in the
sources is invisible to a repository-level run.

The nested discovery, the flag set and the output format that the module
parses are validated against Oxlint `^1.97.0`.

The takeover replaces the flag surface of the ESLint `repo lint`:
`--since`, `--format`, `--output-file` and the success-cache flags are
rejected with a pointer at `repo run lint`, which keeps supporting them.

```text
USAGE:
  backstage-cli repo lint [options]

FLAGS:
      --fix                          Attempt to automatically fix violations
      --fix-dangerously              Apply fixes and suggestions the linter considers dangerous
      --fix-suggestions              Apply auto-fixable suggestions; may change program behavior
  -h, --help                         Show help
      --max-warnings <number>        Fail if more than this number of warnings are reported. -1 allows warnings. Defaults to no limit.
```

During migration, add the nested `oxlint.config.mts` wrapper to each package
one by one. `package lint` and `repo run lint` pick up each package as it
opts in, and `repo lint` keeps reporting an error with a pointer to `repo
run lint` until the
last ESLint package is converted. `repo run lint --since <ref>` scopes the
run to the packages changed since a reference, so a migration in progress
only lints what changed. A `--max-warnings` value passed to a run becomes
the repository-wide warning budget of the batched packages. A package that
sets a positive `maxWarnings` of its own keeps its per-package run, because
one root-level process would share the budget across the whole group; the
forwarded flag still reaches its package command either way.
`--format` is not part of the batched run: a lint script that passes it or
any other non-shareable argument dispatches that package per-package, and
a `--format` in the forwarded flags is rejected as unknown. The same
applies to `--fix-suggestions` and `--fix-dangerously`: they work for
`package lint`, but the `repo run lint` target forwards only `--fix` and
`--max-warnings` in this version, so packages passing the others run per
package.

The module honors `eslint-disable` directives in source comments as a
migration aid. The Backstage rules are consumed from
`@backstage/eslint-plugin` as an Oxlint JavaScript plugin, so ESLint itself
is never loaded. The JavaScript plugin host is in alpha; rule behavior may
drift from ESLint until both sides stabilize.

The factory's default `backstage` preset mirrors the ESLint factory shipped
with the Backstage CLI, so a package switching engines keeps the same
enforcement. The `strict` preset goes beyond it: it enables nearly every
Oxlint rule that the Backstage monorepo already follows or that solves real
bugs, plus `jsdoc` tag-hygiene checks that keep TSDoc and API reports
well-formed, and type-aware checking through `oxlint-tsgolint`. The package
README lists the known differences from the ESLint factory.
