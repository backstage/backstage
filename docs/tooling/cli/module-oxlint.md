---
id: module-oxlint
title: Oxlint Module
description: Oxlint-powered linting for Backstage packages.
---

The Oxlint module (`@backstage/cli-module-oxlint`) provides an Oxlint-backed
implementation of `package lint`, for projects that want to migrate away from
ESLint. Oxlint is a Rust-based linter with a typed rule host. The module
requires Node.js ^24.15 or ^26.13. For more on the linting setup, see the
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
  --format <string>        Lint report output format
  --max-warnings <number>  Fail if more than this number of warnings. -1 allows warnings.
  --output-file <string>   Write the report to a file instead of stdout
```

Supported formats are `default`, `checkstyle`, `github`, `gitlab`, `json`,
`junit`, `sarif`, `stylish`, and `unix`. `checkstyle` and `junit` require a
single configuration group; a run with no groups writes an empty report.

Across the repository, `repo run lint` dispatches each package's `package
lint` in a separate process, so each package uses the engine its own
configuration selects. The module itself registers `package lint` with the
same `repo run lint` target as the bundled ESLint lint. See
[repo run lint](./module-lint.md#repo-run-lint).

The module honors `eslint-disable` directives in source comments as a
migration aid, and uses `@typescript-eslint/parser` solely to locate
suppression comments. ESLint itself is never loaded.
