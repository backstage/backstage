# Catalog Incremental Ingestion

Frontend plugin that adds an **Incremental Ingestion** tab to
[DevTools](https://github.com/backstage/backstage/tree/master/plugins/devtools).
The tab lists incremental entity providers, the current action and next action
for each one, the last error, and the ingestion marks for a selected provider.

## Requirements

Install
[`@backstage/plugin-catalog-backend-module-incremental-ingestion`](https://github.com/backstage/backstage/tree/master/plugins/catalog-backend-module-incremental-ingestion)
on the backend, and register at least one incremental entity provider. Without
that module, the tab's request returns a 404. The routes are described in the
[incremental entity providers](https://backstage.io/docs/features/software-catalog/external-integrations/incremental-entity-providers)
documentation.

## Installation

```shell
yarn --cwd packages/app add @backstage/plugin-catalog-incremental-ingestion
```

In an app using the new frontend system with feature discovery enabled (for
example, `app.packages: all`), the tab appears under DevTools when
[`@backstage/plugin-devtools`](https://github.com/backstage/backstage/tree/master/plugins/devtools)
is also installed. Without discovery, register this plugin's default export in
`createApp({ features: [...] })`. The subpage does not need an `app.extensions`
entry. This plugin does not support the legacy frontend system.

For more details, see
[installing plugins](https://backstage.io/docs/frontend-system/building-apps/installing-plugins).

## Development

Serve the plugin in isolation by running `yarn start` in this directory. That
is only meant for local development, and the setup lives in the
[/dev](./dev) directory.
