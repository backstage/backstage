> For the complete documentation index, see [llms.txt](/llms.txt)

# Commands

> Index of all commands available in the Backstage CLI.

This page lists all commands provided by the Backstage CLI. Each command belongs
to a [CLI module](https://backstage.io/docs/tooling/cli/modules.md) — follow the links below for detailed
documentation including options and examples.

## help

This command displays a help summary or detailed help screens for each command.
Below is a cleaned up output of `yarn backstage-cli --help`:

```text
new [options]                                  Open up an interactive guide to creating new things in
                                                your app
auth [command]                                 Authentication commands
actions [command]                              Backstage action commands
config:docs [options]                          Browse the configuration reference documentation
config:print [options]                         Print the app configuration for the current package
config:check [options]                         Validate that the given configuration loads and matches
                                                schema
config:schema [options]                        Print configuration schema
repo [command]                                 Commands that run across an entire Backstage project
package [command]                              Lifecycle scripts for individual packages
migrate [command]                              Migration utilities
versions:bump [options]                        Bump Backstage packages to the latest versions
versions:migrate [options]                     Migrate plugins to the @backstage-community namespace
translations [command]                         Translation message management
build-workspace <workspace-dir> [packages...]  Builds a temporary dist workspace from the provided
                                                packages
create-github-app <github-org>                 Create new GitHub App in your organization.
info                                           Show helpful information for debugging and reporting bugs
help [command]                                 display help for command
```

## Commands by Module

### [Auth Module](https://backstage.io/docs/tooling/cli/module-auth.md)

| Command            | Description                               |
| ------------------ | ----------------------------------------- |
| `auth login`       | Log in the CLI to a Backstage instance    |
| `auth logout`      | Log out and clear stored credentials      |
| `auth show`        | Show details of an authenticated instance |
| `auth list`        | List authenticated instances              |
| `auth print-token` | Print an access token to stdout           |
| `auth select`      | Select the default instance               |

### [Actions Module](https://backstage.io/docs/tooling/cli/module-actions.md)

| Command                  | Description                                           |
| ------------------------ | ----------------------------------------------------- |
| `actions list`           | List available actions from configured plugin sources |
| `actions execute`        | Execute an action                                     |
| `actions sources add`    | Add a plugin source for action discovery              |
| `actions sources list`   | List configured plugin sources                        |
| `actions sources remove` | Remove a plugin source                                |

### [Catalog Module](https://backstage.io/docs/tooling/cli/module-catalog.md)

| Command              | Description                                                               |
| -------------------- | ------------------------------------------------------------------------- |
| `catalog list`       | List catalog entities with optional filters                               |
| `catalog get`        | Get a specific catalog entity by reference                                |
| `catalog validate`   | Validate an entity YAML file or standard input against the catalog schema |
| `catalog register`   | Register a catalog entity from a location URL                             |
| `catalog unregister` | Unregister a catalog entity by location                                   |

### [Scaffolder Module](https://backstage.io/docs/tooling/cli/module-scaffolder.md)

| Command            | Description                                              |
| ------------------ | -------------------------------------------------------- |
| `template list`    | List available software templates                        |
| `template execute` | Execute a software template by reference                 |
| `template dry-run` | Validate a software template file without making changes |

### [Search Module](https://backstage.io/docs/tooling/cli/module-search.md)

| Command       | Description                     |
| ------------- | ------------------------------- |
| `search`      | Search across all content types |
| `docs search` | Search TechDocs content         |

### [Build Module](https://backstage.io/docs/tooling/cli/module-build.md)

| Command            | Description                                             |
| ------------------ | ------------------------------------------------------- |
| `repo start`       | Start packages for local development                    |
| `repo build`       | Build packages in the project                           |
| `repo clean`       | Delete cache and output directories across the project  |
| `package start`    | Start a package for local development                   |
| `package build`    | Build a package for production deployment or publishing |
| `package bundle`   | Bundle a plugin for dynamic loading (experimental)      |
| `package clean`    | Delete cache directories                                |
| `package prepack`  | Prepare a package for packaging before publishing       |
| `package postpack` | Restore changes made by prepack                         |
| `build-workspace`  | Build a temporary dist workspace from provided packages |

### [Config Module](https://backstage.io/docs/tooling/cli/module-config.md)

| Command         | Description                                          |
| --------------- | ---------------------------------------------------- |
| `config:docs`   | Browse the configuration reference documentation     |
| `config:print`  | Print the app configuration                          |
| `config:check`  | Validate that configuration loads and matches schema |
| `config:schema` | Print the configuration schema                       |

### [AI Module](https://backstage.io/docs/next/tooling/cli/module-ai.md)

| Command            | Description                                                                     |
| ------------------ | ------------------------------------------------------------------------------- |
| `ai resolve`       | Show which catalog AI skills apply to this repository and why                   |
| `ai skills sync`   | Install the catalog AI skills that apply to this repository using skills.sh     |
| `ai skills status` | Show which of the catalog AI skills that apply to this repository are installed |
| `ai hooks install` | Install an agent session start hook that keeps catalog AI skills in sync        |

### [GitHub Module](https://backstage.io/docs/tooling/cli/module-github.md)

| Command             | Description                                  |
| ------------------- | -------------------------------------------- |
| `create-github-app` | Create a new GitHub App in your organization |

### [Info Module](https://backstage.io/docs/tooling/cli/module-info.md)

| Command | Description                                               |
| ------- | --------------------------------------------------------- |
| `info`  | Show helpful information for debugging and reporting bugs |

### [Lint Module](https://backstage.io/docs/tooling/cli/module-lint.md)

| Command         | Description                                                        |
| --------------- | ------------------------------------------------------------------ |
| `package lint`  | Lint a package                                                     |
| `repo lint`     | Lint all packages in the project                                   |
| `repo run lint` | (experimental) Lint each package that lints with the Backstage CLI |

### [Maintenance Module](https://backstage.io/docs/tooling/cli/module-maintenance.md)

| Command                  | Description                               |
| ------------------------ | ----------------------------------------- |
| `repo fix`               | Automatically fix packages in the project |
| `repo list-deprecations` | List deprecations                         |

### [Migrate Module](https://backstage.io/docs/tooling/cli/module-migrate.md)

| Command                        | Description                                            |
| ------------------------------ | ------------------------------------------------------ |
| `versions:bump`                | Bump Backstage packages to the latest versions         |
| `versions:migrate`             | Migrate plugins to the @backstage-community namespace  |
| `migrate package-roles`        | Add package role field to packages                     |
| `migrate package-scripts`      | Set package scripts according to each package role     |
| `migrate package-exports`      | Synchronize package subpath export definitions         |
| `migrate package-lint-configs` | Migrate to @backstage/cli-module-eslint/config/factory |
| `migrate react-router-deps`    | Migrate react-router dependencies to peer dependencies |

### [New Module](https://backstage.io/docs/tooling/cli/module-new.md)

| Command | Description                                                  |
| ------- | ------------------------------------------------------------ |
| `new`   | Open an interactive guide to creating new things in your app |

### [Test Module](https://backstage.io/docs/tooling/cli/module-test.md)

| Command         | Description                                             |
| --------------- | ------------------------------------------------------- |
| `repo test`     | Run tests across the project                            |
| `repo run test` | Run the tests of each package separately (experimental) |
| `package test`  | Run tests for a single package                          |

### [Translations Module](https://backstage.io/docs/tooling/cli/module-translations.md)

| Command               | Description                               |
| --------------------- | ----------------------------------------- |
| `translations export` | Export translation messages to JSON files |
| `translations import` | Generate translation resource wiring code |

### [Yarn Package Manager Module](https://backstage.io/docs/tooling/cli/module-package-manager-yarn.md)

| Command             | Description                             |
| ------------------- | --------------------------------------- |
| `pm verify-patches` | Verify Yarn patch references and health |
