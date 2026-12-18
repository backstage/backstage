# @backstage/plugin-catalog-backend-module-msgraph

This is an extension module to the `plugin-catalog-backend` plugin, providing a
`MicrosoftGraphOrgEntityProvider` that ingests organization data from the
Microsoft Graph API. Use it to import users and groups from Entra ID (formerly
Azure Active Directory) or Office 365.

## Installation

From your Backstage root directory, install the package in your backend:

```sh
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-msgraph
```

Then register it in `packages/backend/src/index.ts`:

```ts
backend.add(import('@backstage/plugin-catalog-backend-module-msgraph'));
```

See the [Microsoft Graph org data documentation](https://backstage.io/docs/integrations/azure/org)
for authentication, provider configuration, filtering users and groups, custom
transformers and troubleshooting.

## Registering the provider with the legacy backend system

The `MicrosoftGraphOrgEntityProvider` is not registered by default, so you have
to register it in the catalog plugin. Pass the target to reference a provider
from the configuration.

```diff
 // packages/backend/src/plugins/catalog.ts
+import { MicrosoftGraphOrgEntityProvider } from '@backstage/plugin-catalog-backend-module-msgraph';

 export default async function createPlugin(
   env: PluginEnvironment,
 ): Promise<Router> {
   const builder = await CatalogBuilder.create(env);

+  builder.addEntityProvider(
+    MicrosoftGraphOrgEntityProvider.fromConfig(env.config, {
+      logger: env.logger,
+      scheduler,
+    }),
+  );
```

Instead of configuring the refresh schedule inside the config (per provider instance),
you can define it in code (for all of them):

```diff
-      scheduler,
+      schedule: env.scheduler.createScheduledTaskRunner({
+        frequency: { hours: 1 },
+        timeout: { minutes: 50 },
+        initialDelay: { seconds: 15},
+      }),
```
