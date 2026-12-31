> For the complete documentation index, see [llms.txt](/llms.txt)

# Building Backends

> Building backends using the backend system

:::note

If you have an existing backend that is not yet using the new backend
system, see [migrating](https://backstage.io/docs/backend-system/building-backends/migrating.md).

:::

This section covers how to set up and customize your own Backstage backend. It covers some aspects of how backend instances fit into the larger system, but for a more in-depth explanation of the role of backends in the backend system, see [the architecture section](https://backstage.io/docs/backend-system/architecture/backends.md).

## Overview

A minimal Backstage backend is very lightweight. It is a single package with a `package.json` file and a `src/index.ts` file, not counting surrounding tooling and documentation. The package is typically placed within the `packages/backend` folder of a Backstage monorepo, but that is up to you. The backend package is part of any project created with `@backstage/create-app`, so you typically do not need to create it yourself.

When you create a new project with `@backstage/create-app`, you'll get a backend package with a `src/index.ts` that looks something like this:

```ts
import { createBackend } from '@backstage/backend-defaults'; // Omitted in the examples below

const backend = createBackend();

backend.add(import('@backstage/plugin-app-backend'));
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);

backend.start();
```

There will be a couple more plugins and modules in the initial setup, but the overall layout is the same.

What we're doing in this file is creating a new backend using `createBackend`, and then installing a collection of different plugins, modules, and services that we want to be part of that backend. Plugins are standalone features, modules augment existing plugins or modules, while services can be used to override behavior for deeper customizations. Each module can only target a single plugin, and that plugin must also be present in the same backend. Finally, we start up the backend by calling the `start` method.

## Customization

Apart from installing existing plugins and modules in the backend, there are a couple of different ways in which you can customize your backend installation.

### Configuration

Perhaps the most accessible way is through static configuration, which you can read more about in the documentation for how to [write configuration](https://backstage.io/docs/conf/writing.md). Many different aspects of the backend can be configured, including both the behavior of the backend itself, as well as many plugins or modules. You'll need to refer to the documentation of each plugin or module to see what configuration is available. Also be sure to check out the documentation of the [core services](https://backstage.io/docs/backend-system/core-services/index.md), as that also covers how to configure those.

### Services

Speaking of services, they are another important point of customization. Services allow you to make deeper and broader customizations of the backend. They are similar to [Utility APIs](https://backstage.io/docs/api/utility-apis.md) in the frontend system, using dependency injection to make common functionality available to plugins and modules. You can read more about services in the [architecture section](https://backstage.io/docs/backend-system/architecture/services.md).

There is a core set of services that must be installed in all backends, for things like logging, database access, serving HTTP, and so on. Luckily, all of these services are installed by default when you use `createBackend` from the `@backstage/backend-defaults` package, which is what you have in a standard setup.

All of these services can be replaced with your own implementations if you need to customize them. The simplest way to do this is to use the existing service implementations but with additional options. Many of the core services can be customized this way, but not all, as they don't all have meaningful options.

For example, let's say we want to customize the core configuration service to enable remote configuration loading. That would look something like this:

```ts
import { rootConfigServiceFactory } from '@backstage/backend-app-api';

const backend = createBackend();

backend.add(
  rootConfigServiceFactory({
    remote: { reloadIntervalSeconds: 60 },
  }),
);
```

This will make it possible to pass URLs as configuration targets, and those URLs will be polled every 60 seconds for changes.

There is one exception to the above, which is the built-in `PluginMetadataService` that is provided by the framework and is not possible to override.

### Custom Service Implementations

When overriding services you are not limited to the existing implementations, you can also provide your own custom service factories. This will let you globally override services with completely custom implementations, or build on existing implementations to add additional logic.

To override a service, you provide it in the `services` option just like above, but this time we need to use `createServiceFactory` to create our factory. For example, if you want to replace the default `LoggerService` with your own, it might look like this:

```ts
const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.logger,
    deps: {
      rootLogger: coreServices.rootLogger,
      plugin: coreServices.pluginMetadata,
      config: coreServices.rootConfig,
    },
    factory({ rootLogger, plugin, config }) {
      const labels = readCustomLogLabelsForPlugin(config, plugin); // custom logic
      return rootLogger.child(labels);
    },
  }),
);
```

The `LoggerService` is responsible for creating a specialized logger instance for each plugin, while the `RootLoggerService` is the actual logging implementation. The default implementation of `LoggerService` will decorate the logger with a `plugin` label that contains the plugin ID. Here in our custom implementation we read out additional labels from the configuration and add those as well.

This example touches on the fact that services can have different scopes, being either scoped to individual plugins or the root backend instance. To read more about this, see the [architecture section](https://backstage.io/docs/backend-system/architecture/services.md).

## Split Into Multiple Backends

A more advanced way to deploy Backstage is to split the backend plugins into multiple different backend deployments. Both the [deployment documentation](https://backstage.io/docs/deployment/scaling.md) and [Threat Model](https://backstage.io/docs/overview/threat-model.md#trust-model) explain the benefits of this, so here we'll focus on how to do it.

To create a separate backend we need to create an additional backend package. This package will be built and deployed separately from your existing backend. There is currently no template to create a backend via `yarn new`, so the quickest way is to copy the new package and modify. The naming is up to you and it depends on how you are splitting things up. For this example we'll just use a simple suffix. You might end up with a directory structure like this:

```text
packages/
  backend-a/
    src/
      index.ts
    package.json <- "name": "backend-a"
  backend-b/
    src/
      index.ts
    package.json <- "name": "backend-b"
```

You can now trim down the `src/index.ts` files to only include the plugins and modules that you want to be part of that backend. For example, if you want to split out the scaffolder plugin, you might end up with something like this:

```ts
const backend = createBackend();

backend.add(import('@backstage/plugin-app-backend'));
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);
backend.start();
```

And `backend-b`, don't forget to clean up dependencies in `package.json` as well:

```ts
const backend = createBackend();

backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.start();
```

We've now split the backend into two separate deployments, but we still need to make sure that they can communicate with each other. This is the hard and somewhat tedious part, as Backstage currently doesn't provide an out of the box solution that solves this. You'll need to manually configure the two backends with custom implementations of the `DiscoveryService` and have them return the correct URLs for each other. Likewise, you'll also need to provide a custom implementation of the `DiscoveryApi` in the frontend, unless you surface the two backends via a proxy that handles the routing instead.

### Split backend deployments architecture example

Below is an example of a more elaborate setup where we have three different backend deployments, each with their own set of plugins and modules. Between our frontend app and the backend instances we have a reverse proxy that routes the traffic to the appropriate instance. As an option for securing the Backstage deployment the proxy can be set up as an authenticating reverse proxy as well, denying unauthenticated users access to the backend instances.

![diagram of a backstage deployment with three separate horizontally scaled backend systems](../../assets/backend-system/scaled-deployments.drawio.svg)

In this example we have split out the Catalog and Search plugins into one backend deployment. The proxy routes all traffic for `/api/catalog/` and `/api/search/` to this instance. With this separation we're able to scale and deploy these two plugins independently, and they are also isolated from both a performance and security perspective. Likewise the TechDocs and Scaffolder plugins are split out as well, and then we route the rest of the traffic to our instance that contains the App, Auth, and Proxy plugins.

We also see how each of the plugins have their own logical database, but are often set up to share the actual Database Management System (DBMS) instance. This is of course not a requirement, and you can choose to further divide or consolidate the databases as you see fit.

## Startup Configuration

The `backend.startup` configuration block lets you control how the backend behaves when plugins or plugin modules fail to boot during startup. By default, any plugin or module boot failure is fatal and causes the backend to abort. This configuration lets you make specific plugins or modules optional, or flip the default so that all are optional unless explicitly required.

### Plugin Boot Failure Handling

If a plugin fails to boot, the backend aborts startup by default. You can change this per-plugin using `onPluginBootFailure: continue`:

```yaml
backend:
  startup:
    plugins:
      catalog:
        onPluginBootFailure: continue
```

With this configuration, if the `catalog` plugin crashes during startup, the backend will log the error and continue starting up the remaining plugins. This is useful when troubleshooting data-dependent issues, as it allows you to leave a crashing plugin installed while still allowing the rest of the backend to serve requests.

### Plugin Module Boot Failure Handling

You can apply the same control to individual plugin modules using `onPluginModuleBootFailure`:

```yaml
backend:
  startup:
    plugins:
      catalog:
        modules:
          github: # moduleId as declared in createBackendModule({ moduleId: '...' })
            onPluginModuleBootFailure: continue
```

This allows the `github` catalog module to fail without bringing down the `catalog` plugin or the rest of the backend. Note that the key under `modules` is the `moduleId` declared in `createBackendModule`, not the plugin or entity provider name.

### Setting a Global Default

Instead of opting each plugin into `continue` mode individually, you can flip the global default so that all plugins continue on failure, and only specific ones are required to succeed:

```yaml
backend:
  startup:
    default:
      onPluginBootFailure: continue
    plugins:
      auth:
        onPluginBootFailure: abort
```

In this example, all plugins are optional except `auth`, which is explicitly set to `abort` and is therefore required to start successfully.

The same `default` mechanism works for modules via `onPluginModuleBootFailure`:

```yaml
backend:
  startup:
    default:
      onPluginModuleBootFailure: continue
    plugins:
      catalog:
        modules:
          github:
            onPluginModuleBootFailure: abort
```

### Full Configuration Reference

```yaml
backend:
  startup:
    # Global defaults applied when not specified per-plugin or per-module
    default:
      # Defaults to 'abort'. Set to 'continue' to make all plugins optional by default.
      onPluginBootFailure: abort # or continue
      # Defaults to 'abort'. Set to 'continue' to make all plugin modules optional by default.
      onPluginModuleBootFailure: abort # or continue

    # Per-plugin and per-module overrides
    plugins:
      <pluginId>:
        # Override the default boot failure behavior for this specific plugin.
        onPluginBootFailure: abort # or continue
        modules:
          <moduleId>:
            # Override the default boot failure behavior for this specific plugin module.
            onPluginModuleBootFailure: abort # or continue
```

## Removing plugins and modules

1. Remove the plugin registration from your backend package, typically in `packages/backend/src/index.ts`. Remove any modules that target the plugin as well, since a module cannot be installed without its target plugin:

   ```diff
   -backend.add(import('@backstage/plugin-scaffolder-backend'));
   -backend.add(import('@backstage/plugin-scaffolder-backend-module-github'));
   ```

1. Remove the plugin and module packages from your backend package:

   ```bash title="From your Backstage root directory"
   yarn --cwd packages/backend remove @backstage/plugin-scaffolder-backend @backstage/plugin-scaffolder-backend-module-github
   ```

1. Remove any configuration that only the removed plugin or module used. If your installation is split into multiple backend packages, repeat these steps for each backend package where the plugin is installed.

:::note
Removing a plugin does not remove data that it already stored, such as database tables or entities ingested into the Software Catalog. Clean up that data separately if it is no longer needed.
:::
