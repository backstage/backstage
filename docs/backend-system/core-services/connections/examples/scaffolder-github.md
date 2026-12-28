---
id: scaffolder-github
title: Scaffolder GitHub credentials example
description: Give the Scaffolder GitHub actions a dedicated connection credential scoped to the Scaffolder plugin
---

# Scaffolder GitHub credentials example

The `@backstage/plugin-scaffolder-backend-module-github` module declares the
`github` connection type and creates a credentials provider from the
connections service. To run Scaffolder GitHub actions with credentials
dedicated to Scaffolder, such as a GitHub App that is allowed to create
repositories, scope an authentication entry to the Scaffolder plugin through
[`match.plugins`](../02-configuring-connections.md#select-a-credential-for-a-plugin):

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: app
        title: Scaffolder app
        appId: ${SCAFFOLDER_APP_ID}
        privateKey: ${SCAFFOLDER_APP_PRIVATE_KEY}
        clientId: ${SCAFFOLDER_APP_CLIENT_ID}
        clientSecret: ${SCAFFOLDER_APP_CLIENT_SECRET}
        match:
          plugins:
            - scaffolder
      - method: app
        title: Catalog app
        appId: ${CATALOG_APP_ID}
        privateKey: ${CATALOG_APP_PRIVATE_KEY}
        clientId: ${CATALOG_APP_CLIENT_ID}
        clientSecret: ${CATALOG_APP_CLIENT_SECRET}
        match:
          plugins:
            - catalog
```

In this example, the Scaffolder GitHub module receives the authentication entry
selected for the `scaffolder` plugin, while the Catalog plugin receives the
entry selected for `catalog`. Entries matched to another plugin are not
visible to the Scaffolder module. See
[plugin scoping](../02-configuring-connections.md#select-a-credential-for-a-plugin)
for how matched entries are ordered, and
[GitHub organization selection](../02-configuring-connections.md#select-a-github-app-by-organization)
for how the GitHub type chooses between multiple GitHub Apps on one host.

An explicit `token` input on a template step takes precedence over the
resolved connection credential for that single execution.

Keep using the `integrations` configuration for host metadata, such as the API
base URL of a GitHub Enterprise Server, because the Scaffolder module reads
host information from the integration registry.
