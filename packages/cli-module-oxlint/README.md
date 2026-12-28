# @backstage/cli-module-oxlint

Oxlint-powered lint commands for the Backstage CLI. Requires Node.js ^24.15
or ^26.13.

## Commands

| Command        | Description                              |
| :------------- | :--------------------------------------- |
| `package lint` | Lint selected package files with Oxlint. |

There is no repository-wide command in this module. Installing it makes
`backstage-cli repo run lint` dispatch per package: packages with an Oxlint
config lint with Oxlint and the rest use the bundled ESLint lint.

Install the module as a development dependency to make Oxlint available:

```shell
yarn add --dev @backstage/cli-module-oxlint
```

`package lint` is toggled per package: a package with an Oxlint config
(`.oxlintrc.js` and similar, discovered from the package directory upward)
lints with Oxlint, and packages without one fall back to the bundled ESLint
lint. `repo run lint` runs each selected package's `backstage-cli package
lint` in its own process and the per-package toggle picks the engine, so no
repository-level configuration is needed. Keep the ESLint configuration until
you switch the project; the module does not migrate source comments or ESLint
configuration for you.

## Configuration

Configuration discovery walks up from the package directory to the repository
root. A repository-level `.oxlintrc.js` at the root opts every package into
Oxlint, which is usually not what you want while migrating; keep the config in
the packages themselves.

Create a CommonJS `.oxlintrc.js` beside each package's `package.json`:

```javascript
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  ignorePatterns: ['templates/**'],
  rules: { 'no-console': 'off' },
});
```

The factory deliberately does not enable a test-framework plugin. Jest,
or any other runner such as Vitest, is the consumer's choice; add it with an
override:

```javascript
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  overrides: [
    {
      files: ['**/*.test.*', '**/__tests__/**'],
      plugins: ['jest'],
      rules: { 'jest/no-focused-tests': 'error' },
    },
  ],
});
```

The `/factory` entry point reads `backstage.role` from the package
manifest and returns native Oxlint configuration. It exports the same callable as
`createPackageConfig`, plus named `createConfig` and `createConfigForRole`
methods. The signatures mirror `@backstage/cli/config/eslint-factory`,
including its `dir` parameter, which only `createPackageConfig` reads the
`package.json` from. The root config uses
the common-library role defaults; packages without local configs inherit it.
If neither
the package nor any parent directory up to the repository root has an Oxlint
config, `package lint` falls back to the bundled ESLint lint instead of
running Oxlint's built-in defaults, which would skip every Backstage rule.
The factory
does not enumerate the workspace or aggregate package roles. The package
directory anchors the config's role and file scopes, so put each config in the
directory passed to the factory.

The default `backstage` preset mirrors the ESLint factory shipped with the
Backstage CLI (`@backstage/cli/config/eslint-factory.js`): the classic rule
set of `eslint-config-carte-blanche` minus the stylistic rules that
`eslint-config-prettier` disables, the TypeScript variants from
`eslint-config-typescript`, the React, React Hooks and `jsx-a11y/recommended`
rules for frontend roles, the `@backstage/recommended` rules, the per-role
restricted imports, and `import/newline-after-import`. As in the ESLint
factory, unused variables in TypeScript files are the TypeScript compiler's
business: `no-unused-vars` only covers plain JavaScript. Every preset runs
type-aware through
[`oxlint-tsgolint`](https://www.npmjs.com/package/oxlint-tsgolint), so lint
also reports TypeScript diagnostics of the package's tsconfig.

Files under `src/**/generated/` also require a blank line after imports, and
`--fix` removes their unused imports, which code generators such as
`backstage-repo-tools package schema openapi generate` rely on. Unused
arguments and `_` prefixed variables are allowed in these files. Package-level
`rules` keep precedence over these generated-file fixes, so set them in
top-level `rules`. Pass native Oxlint options such as `plugins`, `rules`,
`overrides`, `ignorePatterns`, `categories`, and `options` to customize the
returned config; explicit `rules` override factory defaults. Unknown preset
names are rejected; `preset` is consumed by the factory and is not passed to
Oxlint.

The Backstage rules come from `@backstage/eslint-plugin`, loaded as an Oxlint
JavaScript plugin under the `backstage` namespace, so the module never
executes ESLint itself. The plugin host is in alpha, so rule behavior may
drift from ESLint until both sides stabilize. Repository-specific rules and
exceptions belong in the repository's `.oxlintrc.js`; arbitrary `.eslintrc`
extensions are not loaded or executed.

### Differences from the ESLint factory

The base preset matches the ESLint factory's enforcement, with these
exceptions:

- Type awareness is a deliberate addition: every preset lints with
  `oxlint-tsgolint` and reports TypeScript diagnostics, which the ESLint
  factory does not do.

- Oxlint has no rule for restricted-syntax selectors. The React default
  import ban and the winston default-import ban are folded into
  `no-restricted-imports`; the React ban is an error where the ESLint factory
  warns, because one native rule carries one severity. The namespace-import
  half of the React ban rides along with the `default` restriction for as
  long as Oxlint reports namespace imports for it, which is the behavior
  today but not a documented guarantee. The `lodash` named-import
  restriction for common libraries and the backend `__dirname` restriction
  have no Oxlint expression and are not enforced.
- The rules `consistent-this`, `no-dupe-args`, `no-native-reassign`,
  `no-new-object`, `no-octal`, `no-octal-escape`, `spaced-comment`,
  `react/jsx-wrap-multilines` and `react/sort-comp` have no Oxlint
  counterpart and are not enforced. `react/jsx-uses-react` and
  `react/jsx-uses-vars` are no-ops under the Oxlint parser and equally
  omitted. `no-negated-in-lhs` is enforced as `no-unsafe-negation`, its
  modern spelling.
- Test framework presets stay out on purpose. The ESLint factory extends
  `plugin:jest/recommended`; Oxlint ships both `jest` and `vitest` plugins,
  and enabling either by default would conflict with a later adoption of the
  other. Add the test framework of your choice through an override.

## Nested repository-wide configuration

The per-package config for a repository-wide run is an `oxlint.config.mts`
beside the `package.json` that calls the factory with `nested: true`. A
root-level Oxlint process only discovers the JSON and TypeScript config
names on its own, so the plain JavaScript names — `.oxlintrc.js`,
`.oxlintrc.cjs`, `oxlint.config.js`, `oxlint.config.cjs` — only take effect
in runs that pass the config explicitly, like `package lint` does. The
factory's `module.exports` is the function itself, so the wrapper reaches
it through `createRequire`; the annotation keeps the call type-checked:

```typescript
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const createPackageConfig: (
  dir: string,
  options?: Record<string, unknown>,
) => unknown = require('@backstage/cli-module-oxlint/factory');

export default createPackageConfig(import.meta.dirname, {
  nested: true,
});
```

With `nested: true` the factory omits the root-only options from the
emitted configuration and records them where the CLI can read them,
because a config that Oxlint discovers per linted file cannot carry them:
the type-aware and warning-threshold settings, plus the unused-disable-
directive reporting. The repository-wide commands resolve those options
per package, group the packages by them, and pass the matching flags to
the root-level Oxlint process for each group. Everything else about the
factory works the same in nested mode. A package that sets a positive
`maxWarnings` of its own keeps its per-package run: one root-level process
would share the budget across the whole group.

One option cannot be passed on: `respectEslintDisableDirectives`, which
the `strict` preset enables, has no command line flag. A root-level run
of a strict-preset package therefore reports unused disable directives
but does not honor `eslint-disable` comments the way a package-local run
does; that is the price of the much faster repository-wide run.

A hand-written `.oxlintrc.js` config that declares the root-only options
inline can never be nested-safe, and a factory wrapper in a plain
JavaScript file is never discovered by a root-level run: `repo run lint`
dispatches both per package and `repo lint` fails the run with a pointer to
`repo run lint`. Use an `oxlint.config.mts` wrapper with `nested: true` to
join the repository-wide runs. The config must sit in
the package directory itself: Oxlint discovers configs per linted file,
while the CLI resolves them from the package root, so a config nested
deeper in the sources is invisible to a repository-level run.

The nested discovery and the flag set are validated against Oxlint
`^1.97.0`.

The base `backstage` preset does not run type-aware rules; only the `strict`
preset does. To opt a single package in without switching presets, pass
`options: { typeAware: true, typeCheck: true }` to the factory — in nested
mode the options move to the recorded lint options and are passed as flags
by the repository-wide runs.

## Repository-wide linting

Once the workspace contains any Oxlint configuration, the module takes over
`backstage-cli repo lint` and batches plain `repo run lint` selections into
root-level Oxlint processes. The commands, their strictness, batching
behavior, flag surface and the migration path are documented in
[Oxlint Module](https://backstage.io/docs/tooling/cli/module-oxlint/) in the
CLI documentation.

## Strict preset

Select `strict` to go beyond the ESLint factory:

```javascript
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  preset: 'strict',
});
```

Findings from the correctness, suspicious and performance categories fail
the lint. Restriction and style rules only warn: restrictions are
target-platform bans such as `no-async-await`, and formatting is Prettier's
job. Expect a fair number of those warnings in packages with traditional
JavaScript; they carry signal, but they never fail the lint. The pedantic
and nursery categories are curated rather than turned on wholesale. Rules
that solve real bugs, and rules that the Backstage monorepo already
follows, are enabled as errors; rules with a heavy backlog stay off, so
adopting strict leaves a bounded cleanup instead of a flood. The curated
set also covers `jsdoc` tag hygiene, which keeps TSDoc and API reports
well-formed, and keeps rules that earlier versions of the base preset
carried, such as `typescript/no-explicit-any` and `react/jsx-key`. The
preset enables `typeAware` and `typeCheck` (through
[`oxlint-tsgolint`](https://www.npmjs.com/package/oxlint-tsgolint)), reports
unused disable directives as errors, and uses native Oxlint restrictions to
reject `.toLowerCase` and `.toUpperCase` property access and default or
namespace imports from React and Winston. It promotes the rules it names
explicitly to errors and rejects attempts to disable any of those rules, in
overrides as well; rules that only come from a category keep their category
severity and stay configurable. Use configured rule IDs in directives, not
diagnostic codes:
`eqeqeq` works; `eslint(eqeqeq)` is a diagnostic code and cannot be used.
Selecting Oxlint is an explicit migration: legacy ESLint rule
IDs do not have an alias bridge.

## Fixes and warning thresholds

`package lint` forwards a minimal flag set to Oxlint: `--fix`,
`--fix-suggestions`, `--fix-dangerously`, `--max-warnings`,
`--print-config`, and `--config` (explicit configuration, overriding
discovery), plus positional paths. Anything else — rule toggles, plugin
enabling, output format, threads — is expressed in the Oxlint configuration
itself, which the rest of the options are validated against. Reports stream
straight from Oxlint in its default format. Per-package runs report their own
findings, and a batched root-level run streams Oxlint's report for the whole
selection at once. `--max-warnings=-1` allows warnings, matching the ESLint
module. A selection that matches no files exits zero. `repo lint` accepts
`--fix`, `--fix-suggestions`, `--fix-dangerously` and `--max-warnings`, with
no positional directories.

Oxlint applies `--fix` in one pass. Safe fixes are whatever the consumed
rules provide — the Backstage rules are `@backstage/eslint-plugin`
unchanged, including fixes that act on explicit `add-import` directives when
those are present (none are used in this repository). A fix pass can expose
new violations while exiting successfully, so run plain lint after every
`--fix`. The CLI does not repeat fixes automatically.

## Copyright headers

The factory loads `eslint-plugin-notice` as the `notice` plugin so that a
package can require the Apache 2.0 copyright header with `notice/notice`; the
rule is off by default. With `--fix`, the rule inserts the header from the
given template. The factory builds each package configuration on its own, so
enable the rule in every package's `.oxlintrc.js`:

```javascript
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  rules: {
    'notice/notice': [
      'error',
      {
        mustMatch: 'Copyright \\d{4} The Backstage Authors',
        templateFile: 'scripts/templates/copyright-header.txt',
        onNonMatchingHeader: 'replace',
      },
    ],
  },
});
```
