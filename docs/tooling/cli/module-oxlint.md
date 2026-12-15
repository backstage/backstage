> For the complete documentation index, see [llms.txt](/llms.txt)

# Oxlint Module

> Oxlint-powered linting for Backstage packages.

The Oxlint module (`@backstage/cli-module-oxlint`) provides an Oxlint-backed
`package lint`, for projects that want to migrate away from ESLint. The
module requires Node.js ^24.15 or ^26.13. For more on the linting setup, see the
[Oxlint](https://backstage.io/docs/tooling/cli/build-system.md#oxlint-experimental) section in the build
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
repository-wide report. Use `repo run lint` to lint every package in its own
process.

Across the repository, `repo run lint` dispatches each package's `package
lint` in a separate process, so each package uses the engine its own
configuration selects. The module itself registers `package lint` with the
same `repo run lint` target as the bundled ESLint lint. See
[repo run lint](https://backstage.io/docs/tooling/cli/module-lint.md#repo-run-lint).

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
