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
import { createRequire } from 'node:module';
import { createCliModule } from '@backstage/cli-node';

export default createCliModule({
  packageJson: createRequire(import.meta.url)('../package.json') as {
    name: string;
  },
  init: async reg => {
    reg.addCommand({
      path: ['example'],
      description: 'An example command',
      execute: { loader: () => import('./commands/example.ts') },
    });
  },
});
```

The Backstage CLI loads the TypeScript source of CLI modules in your workspace
directly with Node.js, which strips the types without any other processing. This
means that the source must be valid ES modules as Node.js sees them:

- Relative imports must include the file extension, such as `./commands/example.ts`,
  and directory imports must point to the `index.ts` file.
- JSON files can't be imported with a plain `import` statement. Read
  `package.json` with `createRequire` as shown above.

If you have a CLI module created before these requirements were added, and it
fails with an error such as `ERR_IMPORT_ATTRIBUTE_MISSING`,
`ERR_MODULE_NOT_FOUND` or `ERR_UNSUPPORTED_DIR_IMPORT`, apply the two changes
above to your module source by hand. A
[codemod](https://github.com/backstage/codemods) that applies them
automatically is in progress, and its name will be added here once it is
published.

## The `createCliModule` API

The `createCliModule` function accepts an options object with two fields:

- **`packageJson`** — An object with at least a `name` field, typically the
  contents of your `package.json`. The name is used in error messages when command
  conflicts occur.
- **`init`** — An async callback that receives a registry object. Use the
  registry's `addCommand` method to register commands, and `addPackageCommand`
  to register commands under `package`.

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

Set `repoRun` on a command registered with `reg.addPackageCommand` to make it
a target of `backstage-cli repo run`. A target runs the `package` command for
each package in the workspace, in a separate process per package:

```ts
reg.addPackageCommand({
  path: ['test'],
  description: 'Run the tests of the package',
  execute: { loader: () => import('./commands/test') },
  repoRun: {
    description: 'Run the tests of each package',
    packageArgs: ['--no-watch'],
  },
});
```

The CLI registers `repo run` when at least one command has `repoRun`.
The command is experimental and hidden from the help output.
The target is named after the last segment of the command path, so
`backstage-cli repo run test` runs the target above, and
`backstage-cli repo run --help` lists all targets. The `description` defaults
to the description of the command.

When several modules provide different implementations of the same command,
such as alternative lint engines, register the target once in a dedicated
module with `addRunTarget`, and leave `repoRun` off the command registrations
so that no implementation has to keep a copy of the target definition in
sync. Flags are forwarded to the package command variant that is enabled for
each package:

```ts
reg.addRunTarget({
  name: 'lint',
  description: 'Lint all packages that lint with backstage-cli',
  packageCommand: ['package', 'lint'],
  flags: {
    fix: {
      type: Boolean,
      description: 'Attempt to automatically fix violations',
    },
  },
});
```

A package is included if the script in its `package.json` named after the last
segment of the path, such as `test` for `package test`, starts with
`backstage-cli package <path>`. Any further arguments and environment variable
assignments in the script, such as `NODE_OPTIONS=--experimental-vm-modules`,
are passed on to the package command. Arguments in `packageArgs` are always
appended.

Several registrations of the same command path, such as toggled variants from
different modules, share one target. Conditional variants can use different
settings because their `if` conditions select the variant for each package.
For multiple unconditional registrations, `packageArgs`, `workerArgs`,
`workerFlags` and `sharedFiles` must match. Functions cannot be compared by
value, so use the same function reference for `workerArgs`.

The target accepts the flags of all variants. A flag that the selected variant
does not declare is not passed to the package command. The description comes
from the variant without `if`, or else the first variant. The CLI fails if two
variants declare the same flag with different types.

A target can declare its own flags, which are accepted by `repo run <name>`
and forwarded to the package command, after `packageArgs`:

```ts
reg.addPackageCommand({
  path: ['build'],
  description: 'Build the package with Vite',
  execute: { loader: () => import('./commands/build') },
  repoRun: {
    flags: {
      mode: { type: String, description: 'The build mode to use' },
      maxWarnings: { type: Number },
      fix: { type: Boolean },
      tag: { type: [String] },
    },
  },
});
```

Running `repo run build --mode production --max-warnings 0 --fix --tag a --tag b`
then builds each package with those arguments. On the command line the flags are
kebab-case, so `maxWarnings` is passed as `--max-warnings`. Boolean flags can be
negated with `--no-`, such as `--no-fix`, and array flags can be repeated. The
flag names `since`, `package`, `include-dependents`, `concurrency`, `verbose`,
`success-cache`, `success-cache-dir` and `watch` are reserved, and registration
fails if a target declares one of them.

The `workerArgs` option splits the CPU budget between packages and the workers
that each package command starts, which avoids oversubscribing the machine when
several packages run at once. It is a function that returns the arguments for a
given number of workers, which is the CPU count divided by the number of
packages running at the same time, and at least 1. The arguments are not added
to a package whose script or a declared flag already passes the same flag:

```ts
reg.addPackageCommand({
  path: ['test'],
  description: 'Run the tests of the package',
  execute: { loader: () => import('./commands/test') },
  repoRun: {
    workerArgs: workers => [`--maxWorkers=${workers}`],
  },
});
```

If other flags also set the worker count, list them in `workerFlags` so that they
are treated the same way. For Jest this is `['-i', '--runInBand', '-w']`.

If the command reads shared files outside of the packages, such as a setup file
referenced from the root configuration, list them in `sharedFiles`, resolved
against the repository root. They are part of the `--success-cache` keys of
every package, and editing them re-runs every package in `--watch` mode.

If a command depends on an inherited environment variable that is normally
excluded from the success cache as volatile, list its name in `env`. The cache
then includes its value. Script environment assignments are always included.
Cache files in the configured success-cache directory are excluded from watch
re-runs and package cache inputs.

Pressing Ctrl+C stops scheduling new work, kills the process groups of the
running package commands, and exits with code 1 when any package failed during
the session; otherwise it exits with the conventional signal exit code. On
Windows there are no process groups, so grandchildren spawned by a package
command are not killed with it.

Selection also runs the local dependents of the selected packages, which
`--no-include-dependents` turns off. The command also supports `--since <ref>`, `--watch`, `--concurrency <n>`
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
target is an error. The command rejects `--` and options not declared by the
target. Declared flags are forwarded to the package command.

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
