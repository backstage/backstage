---
id: package-managers
title: Package Managers
description: Which package managers the Backstage CLI supports, how it detects them, and how a pnpm app differs from a Yarn app.
---

The Backstage CLI runs package manager commands and reads the lockfile of your project. It supports Yarn and pnpm. Yarn is the default, and the rest of the documentation uses Yarn commands. Where a page says `yarn <script>` for a script of your project, a pnpm project runs `pnpm <script>` instead. Commands that are specific to Yarn have their own pnpm forms: `yarn workspace <name> <script>` becomes `pnpm --filter <name> <script>`, and `yarn install --immutable` becomes `pnpm install --frozen-lockfile`. For how the Backstage CLI commands themselves differ, see [Commands in pnpm projects](#commands-in-pnpm-projects).

:::caution[Experimental]
pnpm support is experimental. The CLI, the app template, and this page may change in ways that require manual updates to your project.
:::

## Supported package managers

- **Yarn** is the default. The app template ships Yarn 4. Every part of the CLI and the app template supports it.
- **pnpm 11.28 or a later 11.x release, and pnpm 12.7 or later** are supported on Linux and macOS. Older releases do not link workspace packages into the root `node_modules` under the `hoisted` node linker, which backend plugins in the workspace rely on to find their own files. Commands that run pnpm fail with an error that names the supported versions when they find another pnpm version. The end-to-end tests run on Linux with pnpm 11.28 and 12.7, each with both the `hoisted` and the `isolated` node linker, and with the pnpm version that the app template pins. See [Node linkers](#node-linkers) and [Known gaps](#known-gaps).

## Workspace root and installation root

The CLI tells two directories apart:

- The _workspace root_ is the closest parent directory that holds a `pnpm-workspace.yaml` file with a `packages` field, or whose `package.json` has a `workspaces` field. The lockfile, the package manager settings, and pnpm catalogs live here. These rules decide which directory that is:
  - A `pnpm-workspace.yaml` file with only settings belongs to a single package and doesn't start a workspace. One that can't be parsed counts as a workspace, and pnpm reports the error when it runs.
  - pnpm reads its workspace packages from `pnpm-workspace.yaml`, so below a `pnpm-workspace.yaml` file with a `packages` field, a `workspaces` field doesn't start a workspace of its own.
  - A Yarn project is never part of a pnpm workspace, and a `pnpm-workspace.yaml` file in it isn't read. One with a `workspaces` field is always a workspace of its own, even when the patterns of a pnpm workspace above it match it, and in and above one without that field only the `workspaces` field counts.
  - A Yarn project is one whose `packageManager` field names Yarn, or, without that field, whose `devEngines.packageManager` names Yarn before pnpm. When neither names Yarn or pnpm, it is one with a `yarn.lock` and no `pnpm-lock.yaml`.
  - Nothing above a directory with a `workspaces` field fails the lookup or moves the root. A `package.json` or `pnpm-workspace.yaml` file up there that can't be read or parsed is ignored.
- The _installation root_ is the Backstage installation that commands such as `repo start`, `versions:bump`, `info`, and `new` work on. Its `backstage.json` file records the Backstage version, and the default configuration files, such as `app-config.yaml`, are loaded from it. In a pnpm workspace it is the closest parent directory, up to the workspace root, that holds a `backstage.json` file, and otherwise the workspace root. The `repo` commands, such as `repo test`, `repo lint`, and `repo build`, work on the workspace packages inside it. They read the packages of a pnpm workspace from `pnpm-workspace.yaml`, also when the root `package.json` still has a `workspaces` field. In a Yarn workspace it is always the workspace root.

When neither root is found, both are the working directory, so the configuration files are loaded from there.

In most projects both roots are the same directory. In a large pnpm monorepo, a Backstage installation can live in a subdirectory of a workspace that holds other projects too. The design assumes one Backstage version per workspace. To set up an installation in a subdirectory:

1. Keep the `backstage.json` file of the installation in its directory. Every Backstage app has one, and the CLI uses it to find the installation.
1. List the installation directory and its packages in the `pnpm-workspace.yaml` file of the workspace root. pnpm only installs the dependencies of the projects that the file lists, and the CLI loads its modules, such as `@backstage/cli-defaults`, from the dependencies of the installation `package.json`.

```yaml title="pnpm-workspace.yaml"
packages:
  - apps/backstage
  - apps/backstage/packages/*
  - apps/backstage/plugins/*
  - libs/*
```

The installation `package.json` doesn't need a `workspaces` field. If it has one and `pnpm-workspace.yaml` doesn't list the installation directory, `pnpm install` in that directory creates a `pnpm-workspace.yaml` file from the field with pnpm 12.7 and later, which makes the installation a workspace of its own.

## Detection

The CLI looks at the workspace root and picks the package manager in this order:

1. The `packageManager` field in the root `package.json`, when it names `yarn` or `pnpm`. Without that field, the `devEngines.packageManager` field. When it lists several package managers, the first supported one counts.
1. A `pnpm-lock.yaml` file: pnpm.
1. A `yarn.lock` file: Yarn.
1. A `pnpm-workspace.yaml` file: pnpm.
1. A `workspaces` field in the root `package.json`: Yarn.
1. Otherwise Yarn, with a warning.

The `packageManager` field comes first, so that a lockfile left behind by another package manager does not decide which one the CLI uses. This matters while migrating, when the old lockfile is still in the project. A workspace with both a `pnpm-lock.yaml` and a `yarn.lock` file gets a warning about the extra lockfile. When `packageManager` and `devEngines.packageManager` name different package managers, `packageManager` decides and the CLI warns.

A `packageManager` or `devEngines.packageManager` value other than `yarn` or `pnpm` does not select anything. The CLI warns that the field was ignored and continues with the rest of the list. If there is nothing else to go on, the command fails instead of writing a `yarn.lock` into a project that picked another package manager.

Detection only reads the workspace root. Warnings go to stderr, so the JSON output of commands such as `info --format json` stays parseable.

CLI modules get the same result from the experimental `detectPackageManager` function in `@backstage/cli-node/alpha`. The Yarn package manager module is the exception and works with Yarn only.

## Creating a pnpm app

Pass `--package-manager pnpm` to `@backstage/create-app`:

```shell
npx @backstage/create-app@latest --package-manager pnpm
```

When the command runs through pnpm, pnpm is selected without the option, except for a custom template from `--template-path`, which only uses pnpm with the option, and for `--legacy`, which only supports Yarn:

```shell
pnpm create @backstage/app
```

The prerequisite check verifies that pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is installed. After the files are written, `create-app` runs `pnpm install` and `pnpm tsc`. Yarn apps get a seed `yarn.lock` with a few known-good dependency pins. pnpm apps do not, and any such pin goes into `overrides` in the template instead. Without a seed lockfile, the initial commit of the app would have no lockfile, so `create-app` adds the `pnpm-lock.yaml` that the install creates to that commit. With `--skip-install`, commit `pnpm-lock.yaml` after the first install, before you push the app, since the frozen install of the generated CI workflow needs it.

## What the pnpm template contains

A pnpm app has the same packages and scripts as a Yarn app. These files differ:

- `package.json` sets `packageManager` to pnpm. It has no `workspaces` field and no `resolutions` field.
- `pnpm-workspace.yaml` lists the workspace packages and holds the pnpm settings described below.
- `.yarnrc.yml`, the `.yarn` directory, and `yarn.lock` are not created.
- `packages/backend/Dockerfile` installs pnpm with `npm install -g pnpm@<version>`, where the version matches the `packageManager` field. It copies `package.json`, `backstage.json`, and the skeleton archive, and installs with `pnpm install --frozen-lockfile --prod`, with an optional `.npmrc` build secret for private registries, see [Host Build with pnpm](../deployment/docker.md#host-build-with-pnpm). The skeleton archive holds `pnpm-lock.yaml`, `pnpm-workspace.yaml`, any patch files, and the pnpmfile, see [Commands in pnpm projects](#commands-in-pnpm-projects). The cache mount points at the pnpm store, and the install sets the store to that directory with `--store-dir`, since pnpm would otherwise put a store inside the image.
- `.github/workflows/ci.yml` sets up pnpm with `pnpm/action-setup` and installs with `pnpm install --frozen-lockfile`.
- `.gitignore` ignores `pnpm-debug.log*` instead of the Yarn files, and `.dockerignore` drops the `.yarn` entries.
- `.prettierignore` ignores `pnpm-lock.yaml`, so that `prettier:check` does not fail on the lockfile.
- The README files and the comments in `packages/app/public/index.html` show pnpm commands.

The template writes plain version ranges for the `@backstage/*` dependencies. You can move them to a catalog yourself, see [Version bumps](#version-bumps).

The `pnpm-workspace.yaml` file looks like this:

```yaml title="pnpm-workspace.yaml"
packages:
  - packages/*
  - plugins/*

nodeLinker: hoisted

minimumReleaseAge: 4320
minimumReleaseAgeExclude:
  - '@backstage/*'

overrides:
  '@types/react': ^18
  '@types/react-dom': ^18

allowBuilds:
  '@scarf/scarf': false
  '@swc/core': false
  esbuild: false
  # ...
```

What each setting does:

- `nodeLinker: hoisted` gives a flat `node_modules` layout, like the one Yarn produces with `nodeLinker: node-modules`. This is the layout that the plugin ecosystem is tested against. See [Node linkers](#node-linkers).
- `minimumReleaseAge: 4320` tells pnpm to only resolve dependency versions that have been published for at least three days, which limits exposure to compromised releases. `minimumReleaseAgeExclude` lifts the limit for `@backstage/*`, so `versions:bump` can move to a Backstage release on the day it is published. The Yarn template does the same with `npmMinimalAgeGate` and `npmPreapprovedPackages`. This turns the protection off for the packages that a Backstage app depends on most. If you would rather wait for those too, remove the exclusion, and `versions:bump` fails until a release is three days old.
- `overrides` holds the React type pins of the `resolutions` field of the Yarn template. pnpm ignores `resolutions`, so the pins live here.
- `allowBuilds` controls which dependencies may run their install scripts. pnpm blocks all of them by default. The template lists the dependencies of a new app and keeps their scripts off, like `enableScripts: false` in the Yarn template, since a new app works without them. If a package needs its script, set it to `true`.

The template keeps the pnpm default `autoInstallPeers: true`. When a package has a peer dependency that the version installed in the project does not satisfy, pnpm installs a second copy that does, next to that package. Yarn only warns about the unmet peer dependency and uses the installed version. A second copy of a package such as `@mui/material` can break styling or React context. To get the Yarn behavior under the `hoisted` node linker, set `autoInstallPeers: false` in `pnpm-workspace.yaml` and check the warnings that `pnpm install` prints. Under the `isolated` linker, an unmet peer dependency is then not available to the package at all.

### Adding a dependency with build scripts

When you add a dependency that runs a build script on install, `pnpm install` fails with `ERR_PNPM_IGNORED_BUILDS` and lists the packages that are not covered by `allowBuilds`. Add each listed package to `allowBuilds`. Use `true` when the script builds something the package needs, and `false` when it only prints a message. Then run `pnpm install` again:

```yaml title="pnpm-workspace.yaml"
allowBuilds:
  my-native-dependency: true
```

## Version bumps

`versions:bump` resolves the target version of every matching package once, and writes each version where the dependency is already declared:

- A plain range, such as `^1.2.0`, is updated in the `package.json` that declares it.
- A `catalog:` reference is updated in the default catalog of the root `pnpm-workspace.yaml`.
- A `catalog:<name>` reference is left alone, unless you pass `--catalog <name>`. When all Backstage dependencies refer to named catalogs, the command without `--catalog` changes nothing, not even the release in `backstage.json`.

With `--catalog <name>`, the command updates the entries of that catalog and nothing else. This is useful when you deliberately keep a second release line, such as a `backstage-next` catalog during a migration:

```shell
pnpm backstage-cli versions:bump --catalog backstage-next --release next
```

A catalog that does not exist is an error, so that a typo does not create a catalog that nothing refers to. So is a Backstage dependency that refers to a catalog the workspace doesn't define, and the error names the dependency. The command checks both before it changes any files.

A catalog belongs to the whole workspace, so bumping it also moves the packages outside of the Backstage installation that refer to it. `versions:bump` never moves a dependency between a range and a catalog, which keeps it compatible with lint rules that enforce catalog usage. It also leaves `backstage.json` alone when it bumps a named catalog.

Versions that a catalog already lists are changed in place, so the comments and formatting of `pnpm-workspace.yaml` are kept. Adding an entry writes out the whole file, which keeps the comments but may change the formatting.

The catalogs are written first, before any `package.json` file. The writes are not atomic, so if a later write fails, the catalogs stay bumped. Check `git diff` before you run the command again.

When `versions:bump` or `versions:migrate` replaces a moved package, a dependency that refers to a catalog keeps the reference, and the new package name gets an entry with the same version in that catalog, unless the catalog already has one. When the catalog has no entry for either name, the dependency is left as it is, with a warning.

After a bump, moved packages are only replaced in the kind of dependency that the bump updates: version ranges and the default catalog, or with `--catalog <name>` only the references to that catalog.

When a package declares a moved package both in a way that the bump updates and in one that it doesn't, for example in `dependencies` with `catalog:next` and in `devDependencies` with a version range, the package is left as it is, with a warning, since the imports in its source code are replaced as a whole. `versions:migrate` on its own replaces them everywhere.

`overrides` in `pnpm-workspace.yaml` take precedence over both version ranges and catalogs. When overrides pin packages that `versions:bump` bumps, the command warns, since those packages keep the versions that the overrides set until you update or remove them.

`--dry-run` shows the bumps without changing any files. `--dry-run --json` prints the resolved versions as JSON on stdout, with all other output on stderr, so that tools such as Renovate or a build system can reuse the version resolution:

```shell
pnpm backstage-cli versions:bump --dry-run --json
```

The `backstage:^` version protocol needs the Backstage Yarn plugin and is not available with pnpm.

## Commands in pnpm projects

The CLI commands work the same in Yarn and pnpm projects. These are the differences:

- `versions:migrate` and `new` run `pnpm install` after they change `package.json` files. `new` runs the `lint --fix` script of the created package with pnpm.
- `new` writes `catalog:` for the dependencies of the created package that have an entry in the default catalog, so that it works in repositories that require catalogs, for example through the `pnpm/json-enforce-catalog` lint rule. Other dependencies get version ranges. A version that pnpm only installed for other packages gets a caret range of that version, while an exact version that a `package.json` declares stays exact.
- `repo build`, `repo lint`, and `repo test` with `--since` diff `pnpm-lock.yaml` at the given git ref to find changed packages. The names of the workspace packages are read from the same ref. A package also counts as changed when one of its dependencies resolves to another version or patch, even if another package still uses the old one. When the changed lockfile belongs to another package manager, or cannot be compared, all packages count as changed.
- `repo test` finds the packages that `pnpm-workspace.yaml` declares, and for an installation in a subdirectory the ones inside it.
- `repo run` reads `pnpm-lock.yaml` for `--since` and for the keys of `--success-cache`, and re-runs every package in `--watch` mode when it changes. It also finds the package scripts that call the CLI through `pnpm` or `pnpm exec`, such as `pnpm exec backstage-cli package test`.
- `package build` for backend packages and `build-workspace` copy `pnpm-lock.yaml`, `pnpm-workspace.yaml`, the patch files that its `patchedDependencies` setting names, and the pnpmfile into the dist workspace, so that `pnpm install --frozen-lockfile` works there. The lockfile entries of bundled packages, such as the app, are emptied, since their dependencies are left out of the dist workspace, and the entries of workspace packages that the dist workspace doesn't contain are removed. The command logs which ones it removed. Packages that need a pack step, for example with `--alwaysPack`, are packed with `pnpm pack` and keep their `workspace:` and `catalog:` dependency ranges. The backend `skeleton.tar.gz` contains these files too. Only the pnpmfile itself is copied, so a pnpmfile that loads other local files fails the build. Move that code into the pnpmfile.
- `package bundle` makes the bundle a pnpm project of its own, and prunes and installs its lockfile offline. It copies the patch files, the pnpmfile, and the registry settings of the root `.npmrc` file into the bundle, but not auth settings.

  The user, password, and query string of registry URLs are left out, also in the registry settings of `pnpm-workspace.yaml`, but the path is kept, so don't put a token in the path of a registry URL. Registry URLs with `${VAR}` placeholders are left out, since pnpm ignores them in project settings, and so are registry URLs that aren't valid.

  An entry in `overrides` that refers to a root dependency with `$name` gets the range of that dependency. A missing patch file fails the command. A pnpmfile that seems to load a package that is not installed where the bundle is written gets a warning.

  When the pnpm cache lacks a package, the command fails and names the package and the settings that decide where pnpm looks for it. See [package bundle](./cli/module-build.md#lockfile-and-installation).

- `info` prints a `pnpm:` line with the pnpm version. The JSON output has a `packageManager` object with `name` and `version`. The `yarn` field is only present in Yarn projects.
- `package start --link <path>` accepts a pnpm workspace as the linked workspace. See [Linking in Local Packages](./local-dev/linking-local-packages.md).
- Messages that tell you to run a command, such as `repo fix`, print the pnpm form of the command.

Two tools outside the CLI also follow the package manager:

- The fix of the `no-undeclared-imports` rule in `@backstage/eslint-plugin` uses `pnpm add` and `pnpm remove`. It picks pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, or from a `pnpm-lock.yaml` or `pnpm-workspace.yaml` file in the workspace root, also for an installation in a subdirectory of the workspace.
- The **Info** tab of the DevTools plugin reads `pnpm-lock.yaml` in pnpm projects. It lists the installed packages, and the packages in the workspace with the versions in their `package.json` files.

## Running under a build system

pnpm workspaces are often driven by a build system that owns installs and caching. The CLI commands are safe to run in that setting:

- Most commands don't install dependencies. `versions:bump` and `new` run an install unless you pass `--skip-install`. `versions:migrate` always runs one after it changes `package.json` files, and has no option to skip it. `package bundle` installs into its own output directory.
- The success caches of `repo test` and `repo lint` are opt-in.
- A readable lockfile is not required. Without one, `--since` still finds changed packages from the changed files, and counts every package as changed only when git also reports a change to the lockfile. `versions:bump` skips its report of possibly breaking updates, `info` leaves out installed packages, and `repo test` and `repo lint` run without their success cache. `package build` for backend packages and `build-workspace` still fail without a lockfile, since the dist workspace is installed from it.
- The package manager does not have to be on the `PATH` for commands that do not run it. The CLI checks the pnpm or Yarn version the first time it needs it, not when it detects the package manager, so commands that only read the project files, such as `repo test` and `repo lint`, work where the package manager is not available.
- Checking the pnpm version does not write files. pnpm records a pinned pnpm version in `pnpm-lock.yaml` on every command, so the CLI runs `pnpm --version` with the `lockfile` setting turned off.

## Node linkers

The CLI and the backend work with both the `hoisted` and the `isolated` node linker, as long as hoisting is not turned off. The template uses `hoisted`, since plugins with undeclared imports break under `isolated`, and an app must keep working with whatever plugins you install. Many pnpm monorepos run `isolated`, and you can switch to it once your plugins declare all of their imports. The `no-undeclared-imports` lint rule reports the imports that would break.

Two more things change under `isolated`:

- `tsc` only finds the types that the `tsconfig.json` of the CLI names, `@types/node`, `@types/jest`, and `@types/webpack-env`, in the root `node_modules`. The template declares them, together with `@types/react`, in the root `package.json`. It also declares `@backstage/cli-module-eslint` there, which the ESLint configuration of each package loads, and which `hoist: false` would hide. An app that was created before, or migrated from Yarn, needs to add the ones it doesn't declare there.
- The app shares a default set of dependencies with dynamic frontend plugins through module federation, among them `react`, `@material-ui/core`, `@material-ui/styles`, `@mui/material`, and `@emotion/react`. Under `isolated`, a dependency is only shared when the app can import it, which means the app package declares it. The build prints which shared dependencies it skips. Add the ones that your dynamic frontend plugins rely on to the dependencies of the app.

pnpm 11.28 and later 11.x releases, and pnpm 12.7 and later, link workspace packages into the root `node_modules` under `hoisted`, as Yarn does. Under `isolated` with the default `hoist: true`, every package is also linked into the hidden `node_modules/.pnpm/node_modules` directory.

If you set `hoistWorkspacePackages: false`, the backend no longer finds the app package that it serves. Add the app package to the `dependencies` of the root `package.json` with the `workspace:` protocol, as in `"app": "workspace:*"`, which links it into the root `node_modules`. Without that protocol, pnpm looks the package up in the registry. Use `dependencies` rather than `devDependencies`, so that production installs keep it.

### Undeclared third-party dependencies

With `hoist: false` or the global virtual store, a package can only see its own dependencies when the frontend is built. The build of a new app then fails, since two third-party packages import packages that they don't declare. Add the missing dependencies to `pnpm-workspace.yaml`:

```yaml
packageExtensions:
  swagger-ui-react:
    dependencies:
      to-buffer: ^1.2.0
  '@swaggerexpert/json-pointer':
    dependencies:
      '@swagger-api/apidom-core': ^1.0.0
```

The type definitions of a few other packages, such as `octokit`, have the same problem, which `tsc` only reports with `--skipLibCheck false`.

### Global virtual store

pnpm can link dependencies from a global virtual store in its store, instead of from `node_modules/.pnpm` in the project. pnpm 11 and 12 use it with `enableGlobalVirtualStore: true`, and pnpm 12.30 and later with `virtualStoreType: global`. pnpm 13 uses it by default and ignores `enableGlobalVirtualStore`. The `hoisted` linker never uses it, so the template isn't affected.

Under `isolated`, set `virtualStoreType: project` in `pnpm-workspace.yaml`, unless you have checked these points. All supported pnpm versions accept the setting.

- The `Dockerfile` of the backend installs with the pnpm store on a build cache mount, which isn't part of the image. With the global virtual store, `node_modules` in the image would link to packages in that mount. The `Dockerfile` of the template sets `PNPM_CONFIG_VIRTUAL_STORE_TYPE=project` for the install to avoid that, so set it in yours too if it was created before.
- When the backend is started with plain `node`, it only finds the app package if the root `package.json` depends on it, as described under [Node linkers](#node-linkers), and the backend is started from within the project.
- Frontend builds need the [undeclared third-party dependencies](#undeclared-third-party-dependencies).
- Packages in the store can't see the `@types/react` of the root `package.json`. When `tsc` checks the type definitions of libraries, for example with `--skipLibCheck false`, it reports missing React types in some of them.

## Known gaps

- Layouts where a package can only see its own dependencies are not supported: `hoist: false`, and the global virtual store when the backend is started with plain `node` rather than through `pnpm`. The backend plugins of the Backstage repository find their own files there, but a plugin that passes its package name to `resolvePackagePath` from `@backstage/backend-plugin-api`, instead of its module URL, fails to start. The backend also needs the app package in the `dependencies` of the root `package.json`, see [Node linkers](#node-linkers). The `local` TechDocs publisher looks up `@backstage/plugin-techdocs-backend` by name too, and in these layouts it publishes into the temporary directory of the system instead, unless `techdocs.publisher.local.publishDirectory` is set.
- Some third-party packages import packages that they don't declare, which breaks frontend builds with `hoist: false` and the global virtual store. See [Undeclared third-party dependencies](#undeclared-third-party-dependencies).
- Windows is not supported for pnpm projects.
- The `backstage:^` version protocol needs the Backstage Yarn plugin.
- These `@backstage/repo-tools` commands run `yarn` or read `yarn.lock`, and do not work in pnpm projects: `package-docs`, and the OpenAPI `generate` and `fuzz` commands. `generate-patch` works with Yarn patches only.
- `pm verify-patches` from the Yarn package manager module works with Yarn only. `@backstage/cli-defaults` includes the module, so a pnpm app installs it too. The Yarn packages that the command needs, such as `@yarnpkg/core`, are optional peer dependencies of the module, which pnpm does not install.
- A `workspaces` field that is left in the root `package.json` of a pnpm workspace still decides the package list for the tools that read it on their own: `package start --link` for the linked workspace, the rules of `@backstage/eslint-plugin`, the `type-deps` and `peer-deps` commands of `@backstage/repo-tools`, the Playwright projects of `@backstage/e2e-test-utils`, and the configuration schemas that the backend and the DevTools plugin load. The `repo` commands and `versions:bump` read `pnpm-workspace.yaml`. Remove the field when you migrate, as the [migration steps](#migrating-an-existing-app-from-yarn-to-pnpm) say.
- An installation in a subdirectory of a pnpm workspace only has the workspace packages inside its directory as local packages. A package elsewhere in the workspace that the backend depends on is not built or copied into the dist workspace that `package build` and `build-workspace` create, so keep the packages that the installation depends on inside its directory.
- Only one Backstage version per workspace is supported, apart from a deliberate second release line in a named catalog.
- `create-app` cannot generate an app into an existing pnpm workspace.
- `package bundle` copies overrides that point at local files, such as `file:./vendor/foo`, without those files, so the bundle can't install them. Yarn bundles have the same gap with such `resolutions`.
- Only lockfile version 9 is supported, which pnpm 9 through 12 write. pnpm 13 writes version 13 by default, which counts as a lockfile that can't be read, see [Running under a build system](#running-under-a-build-system).
- Catalogs are not supported in Yarn projects. `versions:bump` leaves the `catalog:` references of a Yarn project as they are and warns about them, so bump the catalog entries in `.yarnrc.yml` yourself.
- The Backstage repository itself uses Yarn. Contributing to Backstage does not involve pnpm.

## Migrating an existing app from Yarn to pnpm

:::caution[Experimental]
Try the migration on a branch. These steps follow the differences between the Yarn and pnpm app templates, and do not cover changes you have made to your project.
:::

1. Update the app to a Backstage release with pnpm support while it still uses Yarn. If the app uses `backstage:^` versions, remove the Yarn plugin with `yarn plugin remove @yarnpkg/plugin-backstage` and run `yarn backstage-cli versions:bump`, so that every `package.json` has explicit version ranges.
1. Install pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later.
1. Create `pnpm-workspace.yaml` in the project root with the settings shown in [What the pnpm template contains](#what-the-pnpm-template-contains). Copy the `packages` globs from the `workspaces` field of the root `package.json`.
1. Move the registry settings, such as `npmRegistryServer` and the registries in `npmScopes` from `.yarnrc.yml`, to the `registry` and `registries` settings in `pnpm-workspace.yaml`, with an `@` in front of each scope, for example `'@acme': https://npm.acme.example/` under `registries`. Write the URLs out in full, since pnpm ignores registry and proxy URLs with `${VAR}` placeholders in project files. Unlike `.npmrc`, `pnpm-workspace.yaml` is part of the skeleton that the Docker image installs from.
1. Move the proxy and certificate settings, such as `httpsProxy`, `httpsCaFilePath`, and `enableStrictSsl` from `.yarnrc.yml`, to the project `.npmrc` as `https-proxy`, `cafile`, and `strict-ssl`, since pnpm reads some of them only from there. Keep a proxy URL with credentials in your user-level `~/.npmrc` instead. Other settings go to `pnpm-workspace.yaml`, for example `httpTimeout` and `httpRetry` as `fetchTimeout` and `fetchRetries`. If the project has an `.npmrc`, move its settings other than registry, auth, proxy, and certificate settings to `pnpm-workspace.yaml` with camelCase keys, since pnpm ignores them in `.npmrc` without a warning.
1. Move the tokens, such as `npmAuthToken` from `.yarnrc.yml`, to your user-level `~/.npmrc`, each under the URL of its registry, for example `//npm.acme.example/:_authToken=${NPM_TOKEN}`. Use the plain `${NPM_TOKEN}` form, since pnpm 11 doesn't expand the `${NPM_TOKEN:-}` form of Yarn. pnpm does not expand `${VAR}` placeholders in the registry and auth settings of project files. In CI, run `pnpm config set "//npm.acme.example/:_authToken" "$NPM_TOKEN"` before the install, or on GitHub Actions use the `registry-url` input of `actions/setup-node`, with the `scope` input for a scoped registry, and the token in `NODE_AUTH_TOKEN`. See [`.npmrc`](https://pnpm.io/npmrc) in the pnpm documentation.
1. In the root `package.json`, set `packageManager` to your pnpm version, for example `pnpm@12.30.1`, and remove the `workspaces` field.
1. Move the `resolutions` field of the root `package.json` to `overrides` in `pnpm-workspace.yaml`. Entries with a range in the key do not mean the same thing. Yarn applies `"ms@npm:*": "2.0.0"` only to dependencies that are declared with the range `*`, while pnpm applies `'ms@*': 2.0.0` to every version of `ms`. Leave out entries that start with `patch:`, since pnpm can't read them. To limit an override to the dependencies of one package, use the `parent>child` form, for example `'@types/http-proxy-middleware>http-proxy-middleware': ^3.0.7`.
1. Replace the `yarn` calls in the root `package.json` scripts and in `playwright.config.ts`. `node --run` works with every package manager: `yarn workspace backend build` becomes `cd packages/backend && node --run build --`, and `yarn start app` becomes `node --run start -- app`.
1. Change dependencies on other packages of the workspace that use a version range, such as `"@internal/plugin-example": "^0.1.0"`, to the `workspace:^` protocol. Yarn links the workspace package for a matching range, but pnpm looks it up in the registry.
1. Optionally, run `pnpm import`. It creates `pnpm-lock.yaml` from `yarn.lock`, so that the first install keeps the versions that Yarn had locked instead of resolving every dependency again.
1. If the project has Yarn patches in `.yarn/patches`, copy them out of the `.yarn` directory. Then delete `yarn.lock`, `.yarnrc.yml`, and the `.yarn` directory. Remove the Yarn entries from `.gitignore` and `.dockerignore`, and add `pnpm-debug.log*` to `.gitignore` and `pnpm-lock.yaml` to `.prettierignore`. Recreate each patch after the first `pnpm install`: run `pnpm patch <package>`, apply the changes in the directory it prints, and run `pnpm patch-commit <directory>` to write the patch file and the `patchedDependencies` entry.
1. Run `pnpm install`. When a dependency runs a build script that `allowBuilds` does not cover, the install fails with `ERR_PNPM_IGNORED_BUILDS` and lists the packages. Add each of them to `allowBuilds`, then run `pnpm install` again.
1. Update `packages/backend/Dockerfile`: install pnpm with `npm install -g pnpm@<version>`, remove the lines that copy the Yarn files, drop `yarn.lock` from the line that copies `package.json` and the skeleton archive before the install, since the skeleton holds `pnpm-lock.yaml`, `pnpm-workspace.yaml`, any patch files, and the pnpmfile, and replace `yarn workspaces focus --all --production && rm -rf "$(yarn cache clean)"` with `pnpm install --frozen-lockfile --prod`. Change the cache mount of the install step to the pnpm store, `/home/node/.local/share/pnpm/store`, pass the same directory to `pnpm install` with `--store-dir`, and add the `.npmrc` secret mount if you install from a private registry. See [Host Build with pnpm](../deployment/docker.md#host-build-with-pnpm).
1. Update your CI workflow to set up pnpm and run `pnpm install --frozen-lockfile` instead of `yarn install --immutable`. Replace every remaining `yarn` command in the workflow with `pnpm`, and remove the corepack and Yarn cache steps. Add a `pnpm/action-setup` step before `actions/setup-node`, and set `cache: pnpm` on `actions/setup-node`.
1. Run `pnpm tsc`, `pnpm build:all`, and `pnpm test:all` to verify the project.
