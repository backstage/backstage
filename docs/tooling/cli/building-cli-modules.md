---
id: building-cli-modules
title: Custom CLI Modules
description: Guide to building custom CLI modules that extend the Backstage CLI.
---

You can extend the Backstage CLI with custom commands by creating your own CLI
modules. A CLI module is a package that registers one or more commands using the
`createCliModule` API from `@backstage/cli-node`. Once installed as a dependency
in your project, the CLI discovers and loads it automatically.

## Scaffolding a new module

To scaffold a module, use the built-in template:

```bash
yarn new
```

Select the `cli-module` template from the interactive menu. This creates a new
package with the correct structure, including a sample command, a standalone bin
script, and all the required configuration.

## Module structure

A CLI module package has the following structure:

```text
packages/cli-module-example/
  bin/
    backstage-cli-module-example    # Standalone bin script
  src/
    commands/
      example.ts                    # Command implementation
    index.ts                        # Module definition
  package.json
```

### package.json

The `package.json` must set `backstage.role` to `"cli-module"`. This is how the
CLI identifies the package as a module during dependency scanning.

```json title="package.json"
{
  "name": "@mycompany/cli-module-example",
  "version": "0.1.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "publishConfig": {
    "access": "public",
    "main": "dist/index.cjs.js",
    "types": "dist/index.d.ts"
  },
  "backstage": {
    "role": "cli-module"
  },
  "bin": "bin/backstage-cli-module-example",
  "files": ["dist", "bin"],
  "dependencies": {
    "@backstage/cli-common": "...",
    "@backstage/cli-node": "...",
    "cleye": "..."
  },
  "devDependencies": {
    "@backstage/cli": "..."
  }
}
```

### Module definition

The module entry point uses `createCliModule` to register commands:

```ts title="src/index.ts"
import { createCliModule } from '@backstage/cli-node';
import packageJson from '../package.json';

export default createCliModule({
  packageJson,
  init: async reg => {
    reg.addCommand({
      path: ['example'],
      description: 'An example command',
      execute: { loader: () => import('./commands/example') },
    });
  },
});
```

## The `createCliModule` API

The `createCliModule` function accepts an options object with two fields:

- **`packageJson`** — An object with at least a `name` field, typically the
  imported `package.json`. The name is used in error messages when command
  conflicts occur.
- **`init`** — An async callback that receives a registry object. Use the
  registry's `addCommand` method to register commands, and `addRunTarget` to
  register a target for `repo run`.

The `init` callback runs when the module is loaded, not when a command is
executed. Keep it lightweight and use the deferred loader pattern for commands
with heavy dependencies.

## Defining commands

Each command is defined by a `CliCommand` object passed to `reg.addCommand`:

```ts
reg.addCommand({
  path: ['my-tool', 'run'],
  description: 'Run the tool',
  execute: async ({ args, info }) => {
    // Command implementation
  },
});
```

### Command path

The `path` array defines how the command is invoked. Each element becomes a
level in the command hierarchy:

- `['info']` registers `backstage-cli info`
- `['repo', 'test']` registers `backstage-cli repo test`
- `['actions', 'sources', 'add']` registers `backstage-cli actions sources add`

Intermediate nodes in the path are created automatically and appear as command
groups in the help output.

### Description

A short string shown in the help output next to the command name.

### Deprecated and experimental flags

Commands can be marked with `deprecated: true` or `experimental: true`. These
commands are hidden from the `--help` output but can still be used.

### Execute function

The `execute` field supports two patterns:

**Direct execution** — an inline async function:

```ts
reg.addCommand({
  path: ['greet'],
  description: 'Print a greeting',
  execute: async ({ args, info }) => {
    console.log('Hello!');
  },
});
```

**Deferred loading** — a loader that dynamically imports the command
implementation. This is the recommended pattern because it avoids loading heavy
dependencies until the command is actually invoked:

```ts
reg.addCommand({
  path: ['greet'],
  description: 'Print a greeting',
  execute: { loader: () => import('./commands/greet') },
});
```

When using the deferred loader pattern, the command file must export the execute
function as its default export:

```ts title="src/commands/greet.ts"
import type { CliCommandContext } from '@backstage/cli-node';

export default async ({ args, info }: CliCommandContext) => {
  console.log('Hello!');
};
```

### Toggling package commands

Register commands under `package` with `addPackageCommand`. The `path`
option is the path relative to `package`, so `['lint']` registers
`package lint`. A package command can set `if`, a condition that receives the
package directory and its `package.json`. This lets several modules provide the
same command, such as `package lint`, with the right one running for each
package:

```ts
reg.addPackageCommand({
  path: ['lint'],
  description: 'Lint the package with oxlint',
  if: ({ packageJson }) => 'oxlint' in (packageJson.devDependencies ?? {}),
  execute: { loader: () => import('./commands/lint') },
});
```

The condition is evaluated for the package in the current working directory.
The following rules apply when several modules register the same path:

- At most one of them may omit `if`. That command is the fallback, and
  a second command without `if` is reported as a conflict.
- If exactly one command is enabled, it runs.
- If more than one command is enabled, the CLI fails and lists the modules.
- If none is enabled, the fallback runs. Without a fallback, the CLI fails
  with an error that names the package and the candidate modules.

A module that is installed on its own and has `if` set does not replace
the matching command in a default module set. The default command stays
available as the fallback. Setting `if` on a command outside `package`, for
example by passing it to `addCommand`, is an error.

### Run targets

Use `reg.addRunTarget` to register a target for `backstage-cli repo run`. A
target runs a `package` command for each package in the workspace, in a
separate process per package:

```ts
reg.addRunTarget('test', {
  description: 'Run the tests of each package',
  packageCommand: ['package', 'test'],
  packageArgs: ['--no-watch'],
  includeDependents: true,
});
```

The CLI registers `repo run` itself when at least one module provides a target.
`backstage-cli repo run test` then runs the `test` target, and
`backstage-cli repo run --help` lists all targets.

The `packageCommand` must start with `package`. A package is included if the
script named by `scriptName` in its `package.json` starts with
`backstage-cli <packageCommand>`. The script name defaults to the last segment
of `packageCommand`, and any further arguments in the script are passed on.
Arguments in `packageArgs` are always appended.

A target can declare its own flags, which are accepted by `repo run <name>`
and forwarded to the package command, after `packageArgs`:

```ts
reg.addRunTarget('vite', {
  description: 'Build each package with Vite',
  packageCommand: ['package', 'build'],
  flags: {
    mode: { type: String, description: 'The build mode to use' },
    maxWarnings: { type: Number },
    fix: { type: Boolean },
    tag: { type: [String] },
  },
});
```

Running `repo run vite --mode production --max-warnings 0 --fix --tag a --tag b`
then builds each package with those arguments. On the command line the flags are
kebab-case, so `maxWarnings` is passed as `--max-warnings`. Boolean flags can be
negated with `--no-`, such as `--no-fix`, and array flags can be repeated. The
flag names `since`, `package`, `include-dependents`, `concurrency`, `verbose`,
`success-cache`, `success-cache-dir` and `watch` are reserved, and registration
fails if a target declares one of them.

A target can also limit which packages it applies to with `includePackage`.
It takes a package and returns whether the target should run there, which is
useful when a command only makes sense in packages configured for it:

```ts
import { existsSync } from 'node:fs';

reg.addRunTarget('vite', {
  description: 'Build each package with Vite',
  packageCommand: ['package', 'build'],
  includePackage: ({ dir }) => existsSync(`${dir}/vite.config.ts`),
});
```

Packages that fail the gate are reported as `SKIPPED` with the reason `not
enabled`, and are not run.

The `workerArgs` option splits the CPU budget between packages and the workers
that each package command starts, which avoids oversubscribing the machine when
several packages run at once. It takes the name of the flag that sets the worker
count and a function that returns the arguments for a given number of workers,
which is the CPU count divided by the number of packages running at the same
time, and at least 1. The arguments are not added to a package that already
passes the flag in `packageArgs`, its script, or a declared flag:

```ts
reg.addRunTarget('test', {
  description: 'Run the tests of each package',
  packageCommand: ['package', 'test'],
  workerArgs: {
    flag: '--maxWorkers',
    args: workers => [`--maxWorkers=${workers}`],
  },
});
```

The `includeDependents` option sets whether selection also runs the local
dependents of the selected packages. It defaults to `true`, and the
`--include-dependents` and `--no-include-dependents` flags override it. The
command also supports `--since <ref>`, `--watch`, `--concurrency <n>`
(default half the CPU count, or `BACKSTAGE_CLI_CONCURRENCY`), `--verbose`, `-p, --package <selector>`, and `--success-cache`
with `--success-cache-dir`, which skips packages that passed before and have
not changed since. In a terminal it shows a progress view, and without one it
prints one line per finished package. The output of a failing package is
printed, and `--verbose` streams the output of every package.

Positional arguments and `--package` values select packages. A selector is a
package name, a glob on the name with or without its scope, or a package
directory relative to the current directory. Selected packages include their
local dependents unless `--no-include-dependents` is passed, and with `--since`
the result is the intersection. A selector that matches no package for the
target is an error. Unknown options and `--` are errors, unless the target
declared them with `flags`, in which case they are forwarded to the package
command.

Several modules can register the same target name only if their options are
identical. Otherwise the CLI fails with an error that names both modules.

## Command context

The execute function receives a `CliCommandContext` with two fields:

- **`args`** — An array of the remaining command-line arguments after the
  command path has been resolved. For example, if the user runs
  `backstage-cli greet --name World`, the `args` array would be
  `['--name', 'World']`.
- **`info`** — An object with `usage` (the full command path as shown in help,
  for example `"backstage-cli greet"`) and `name` (the command name, for
  example `"greet"`).

## Parsing flags

Commands typically use [`cleye`](https://github.com/privatenumber/cleye) to
parse flags from the `args` array. This is the same library used by all built-in
CLI modules:

```ts title="src/commands/greet.ts"
import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';

export default async ({ args, info }: CliCommandContext) => {
  const { flags } = cli(
    {
      name: info.usage,
      flags: {
        name: {
          type: String,
          description: 'Name to greet',
          default: 'World',
        },
        loud: {
          type: Boolean,
          description: 'Shout the greeting',
        },
      },
    },
    undefined,
    args,
  );

  const greeting = `Hello, ${flags.name}!`;
  console.log(flags.loud ? greeting.toUpperCase() : greeting);
};
```

## Standalone execution

Each CLI module can also run as a standalone program, without the full
`@backstage/cli`. This is useful for distributing a module independently. The
scaffolded template includes a bin script that does this:

```js title="bin/backstage-cli-module-example"
#!/usr/bin/env node
const path = require('node:path');

/* eslint-disable-next-line no-restricted-syntax */
const isLocal = require('node:fs').existsSync(
  path.resolve(__dirname, '../src'),
);

if (isLocal) {
  require('@backstage/cli-node/config/nodeTransform.cjs');
}

const { runCli } = require('@backstage/cli-node');
const cliModule = require(isLocal ? '../src/index' : '..').default;
const pkg = require('../package.json');
runCli({ modules: [cliModule], name: pkg.name, version: pkg.version });
```

The `isLocal` check detects whether a `src/` directory exists next to the bin
script. When running from source during development, it registers a Node.js
transform so TypeScript files can be loaded directly. When running from a
published package, it loads the compiled output instead.

## Installing your module

Once your module is published or available as a workspace package, add it as a
dependency in your project root's `package.json`:

```json title="package.json"
{
  "devDependencies": {
    "@backstage/cli": "...",
    "@mycompany/cli-module-example": "..."
  }
}
```

The CLI discovers it automatically on the next run. Your custom commands appear
in the `--help` output alongside the default commands.

If your module registers a command path that conflicts with a default module from
`@backstage/cli-defaults`, your module takes precedence and the conflicting
default module is silently skipped. See [CLI Modules](./05-modules.md) for more
details on conflict resolution.
