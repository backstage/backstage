# @backstage/cli-module-report-api

CLI module that provides API, CLI and SQL report generation commands for the Backstage repo tools CLI.

## SQL report prerequisites

To generate SQL reports with `--sql-reports`, install `embedded-postgres`
as a dev dependency in your project. The command uses the highest installed
version declared at the root or in a workspace, including npm aliases such
as `"embedded-postgres-16": "npm:embedded-postgres@16"`. It starts one
temporary server and runs each migration target in a separate database.

## Commands

| Command                  | Description                                             |
| :----------------------- | :------------------------------------------------------ |
| `api-reports [paths...]` | Generate API, CLI and SQL reports for selected packages |

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
