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
module.exports = require('@backstage/cli-module-oxlint/oxlint-factory')(
  __dirname,
  {
    ignorePatterns: ['templates/**'],
    rules: { 'no-console': 'off' },
  },
);
```

The factory deliberately does not enable a test-framework plugin. Jest,
or any other runner such as Vitest, is the consumer's choice; add it with an
override:

```javascript
module.exports = require('@backstage/cli-module-oxlint/oxlint-factory')(
  __dirname,
  {
    overrides: [
      {
        files: ['**/*.test.*', '**/__tests__/**'],
        plugins: ['jest'],
        rules: { 'jest/no-focused-tests': 'error' },
      },
    ],
  },
);
```

The `/oxlint-factory` entry point reads `backstage.role` from the package
manifest and returns native Oxlint configuration. It exports the same callable as
`createPackageConfig`, plus named `createConfig` and `createConfigForRole`
methods. Use `createConfig` for a workspace root without a package role and
`createConfigForRole` when the role is supplied directly. The root config uses
the common-library role defaults; packages without local configs inherit it.
If neither
the package nor any parent directory up to the repository root has an Oxlint
config, `package lint` falls back to the bundled ESLint lint instead of
running Oxlint's built-in defaults, which would skip every Backstage rule.
The factory
does not enumerate the workspace or aggregate package roles. The package
directory anchors the config's role and file scopes, so put each config in the
directory passed to the factory.

The default `backstage` preset enables selected correctness and Backstage
rules. Frontend configs load React and JSX accessibility plugins at top level;
backend and CLI configs load Node rules at top level. Those role checks apply to
JavaScript and TypeScript. TypeScript AST rules also live at top level. TypeScript
files under `src/**/generated/` also require a blank line after imports, and
`--fix` removes their unused imports, which code generators such as
`backstage-repo-tools package schema openapi generate` rely on. Like ESLint,
unused arguments and `_` prefixed variables are allowed in these files. Each
check follows the package's top-level setting for its rule and stays off when
the package turns that rule off. When the package doesn't set
`no-unused-vars`, it uses the severity of the `correctness` category. They apply
after package `overrides`, so set them in top-level `rules`. Pass
native Oxlint options such as `plugins`, `rules`, `overrides`, `ignorePatterns`,
`categories`, and `options` to customize the returned config; explicit `rules`
override factory defaults. Unknown preset names are rejected; `preset` is
consumed by the factory and is not passed to Oxlint.

This is a native Oxlint policy, not an ESLint configuration translator or a
promise of complete ESLint parity. The Backstage rules come from
`@backstage/eslint-plugin`, loaded as an Oxlint JavaScript plugin under the
`backstage` namespace, so the module never executes ESLint itself; only
deliberately selected native plugins and Backstage rules are enabled. The
plugin host is in alpha, so rule behavior may drift from ESLint until both
sides stabilize. Repository-specific rules and exceptions belong in the
repository's `.oxlintrc.js`; arbitrary `.eslintrc` extensions are not loaded
or executed.

## Strict preset

Select `strict` for stricter linting:

```javascript
module.exports = require('@backstage/cli-module-oxlint/oxlint-factory')(
  __dirname,
  { preset: 'strict' },
);
```

The preset turns enabled rules and override rules into errors, enables
`typeAware` and `typeCheck` (through [`tsrs`](https://www.npmjs.com/package/tsrs),
the Rust port of the TypeScript checker), and reports unused disable
directives as errors. It uses native Oxlint restrictions to reject
`.toLowerCase` and `.toUpperCase` property access and default or namespace
imports from React and Winston. Use configured rule IDs in directives, not
diagnostic codes: `eqeqeq` works; `eslint(eqeqeq)` is a diagnostic code and
cannot be used. Selecting Oxlint is an explicit migration: legacy ESLint rule
IDs do not have an alias bridge.

## Fixes and warning thresholds

`package lint` forwards a minimal flag set to Oxlint: `--fix`,
`--fix-suggestions`, `--fix-dangerously`, `--max-warnings`,
`--print-config`, and `--config` (explicit configuration, overriding
discovery), plus positional paths. Anything else — rule toggles, plugin
enabling, output format, threads — is expressed in the Oxlint configuration
itself, which the rest of the options are validated against. Reports stream
straight from Oxlint in its
default format; each `repo run lint` package reports its own findings in its
own process rather than a merged repository-wide report. `--max-warnings=-1`
allows warnings, matching the ESLint module. A selection that matches no
files exits zero.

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
module.exports = require('@backstage/cli-module-oxlint/oxlint-factory')(
  __dirname,
  {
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
  },
);
```
