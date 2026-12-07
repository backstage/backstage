# Catalog Incremental Ingestion

Frontend plugin that adds an **Incremental Ingestion** tab to
[DevTools](https://github.com/backstage/backstage/tree/master/plugins/devtools).

## Installation

```shell
yarn --cwd packages/app add @backstage/plugin-catalog-incremental-ingestion
```

The tab appears under DevTools. Requirements, frontend setup, and the routes
are in the
[incremental entity providers](https://backstage.io/docs/features/software-catalog/external-integrations/incremental-entity-providers)
documentation.

## Development

Serve the plugin in isolation by running `yarn start` in this directory. That
is only meant for local development, and the setup lives in the
[/dev](./dev) directory.
