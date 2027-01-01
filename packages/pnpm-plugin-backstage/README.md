# @backstage/pnpm-plugin-backstage

This pnpm plugin adds dependencies that some third-party packages use but don't declare. Without it, those packages can fail when dependencies aren't hoisted, for example with `hoist: false` or the global virtual store.

It works with pnpm 11 and later.

## Installation

Run this command in the root of your project, and commit the changes:

```bash
pnpm add --config @backstage/pnpm-plugin-backstage
pnpm install
```

To update the plugin, run the `add` command again with the new version, for example `@backstage/pnpm-plugin-backstage@0.2.0`, followed by `pnpm install`.

## Package extensions

| Package                                  | Missing dependency                         | Needed until                                                                                     |
| ---------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `@graphiql/react` < 0.30, `graphiql` < 4 | `graphql-ws` (optional peer)               | [graphql/graphiql#3299](https://github.com/graphql/graphiql/issues/3299) is fixed                |
| `@rjsf/utils`                            | `@types/json-schema`                       | Backstage uses version 7                                                                         |
| `@swaggerexpert/json-pointer`            | `@swagger-api/apidom-core` (optional peer) | `@swagger-api/apidom-json-pointer` uses version 3                                                |
| `swagger-ui-react`                       | `to-buffer`                                | [swagger-api/swagger-ui#11097](https://github.com/swagger-api/swagger-ui/pull/11097) is released |

See [`package-extensions.json`](https://github.com/backstage/backstage/blob/master/packages/pnpm-plugin-backstage/package-extensions.json) for the versions that are covered.

If the `packageExtensions` setting of your project has an entry for one of these packages, the plugin leaves that package alone.

The [Backstage Yarn plugin](https://backstage.io/docs/getting-started/keeping-backstage-updated#managing-package-versions-with-the-backstage-yarn-plugin) adds the same extensions.
