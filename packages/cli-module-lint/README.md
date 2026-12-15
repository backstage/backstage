# @backstage/cli-module-lint

CLI module that owns the shared `repo run lint` target for the Backstage CLI.
Lint engines such as [`@backstage/cli-module-lint-eslint`](../cli-module-lint-eslint) and
[`@backstage/cli-module-lint-oxlint`](../cli-module-lint-oxlint) register the
`package lint` command itself; defining the target here means no engine needs
to keep a copy of the target definition in sync.

## Commands

| Command         | Description                                                |
| :-------------- | :--------------------------------------------------------- |
| `repo run lint` | Run `package lint` in every package that has a lint script |

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
