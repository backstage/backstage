---
id: configuration
title: Catalog Configuration
description: Documentation on Software Catalog Configuration
---

## Processors

The catalog has a concept of _processors_ to perform catalog ingestion tasks,
such as reading raw entity data from a remote source, parsing it, transforming
it, and validating it. These processors are configured under the
`catalog.processors` configuration key.

### Static Location Configuration

The simplest configuration for the catalog, as shown in the default
`@backstage/create-app` template, is to declaratively add locations pointing to
YAML files with [static configuration](../../conf/index.md).

Locations are added to the catalog under the `catalog.locations` key:

```yaml
catalog:
  locations:
    - type: url
      target: https://github.com/backstage/backstage/blob/master/packages/catalog-model/examples/components/artist-lookup-component.yaml
```

The `url` type locations are handled by a standard processor included with the
catalog (`UrlReaderProcessor`), so no processor configuration is needed. This
processor _does however_ need an [integration](../../integrations/index.md) to
understand how to retrieve a given URL. For the example above, you would need to
configure the [GitHub integration](../../integrations/github/locations.md) to
read files from [github.com](https://github.com/).

The locations added through static configuration cannot be removed through the
catalog locations API. To remove these locations, you must remove them from the
configuration.

Syntax errors or other types of errors present in `catalog-info.yaml` files will
be logged for investigation. Errors do not cause processing to abort.

When multiple `catalog-info.yaml` files with the same `metadata.name` property
are discovered, one will be processed and all others will be skipped. This
action is logged for further investigation.

### Local File (`type: file`) Configurations

In addition to url locations, you can use the `file` location type to bring in content from the local file system. You should only use this for local development, test setups, and example data, not for production data.
You are also not able to use placeholders in them like `$text`, `$json` or `$yaml`. You can however reference other files relative to the current file. See the full [catalog example data set here](https://github.com/backstage/backstage/tree/master/packages/catalog-model/examples) for an extensive example.

Here is an example pulling in the `all.yaml` file from the examples folder. Note the use of `../../` to go up two levels from the current execution path of the backend. This is typically `packages/backend/`.

```yaml
catalog:
  locations:
    - type: file
      target: ../../examples/all.yaml
```

:::note
There might be cases where you need to test some `file` configurations in a Docker container. In a case like this, as the backend is serving the frontend in a default setup, the path would be from the root. Also, you need to **make sure to copy your files into your container**.

Using the example above that would look like this:

```yaml
catalog:
  locations:
    - type: file
      target: ./examples/all.yaml
```

:::

### Integration Processors

Integrations may simply provide a mechanism to handle `url` location type for an
external provider or they may also include additional processors out of the
box, such as the GitHub [discovery](../../integrations/github/discovery.md)
processor that scans a GitHub organization for
[entity descriptor files](descriptor-format.md).

Check the [integrations](../../integrations/index.md) documentation to see what
is offered by each integration.

### Custom Processors

To ingest entities from an existing system already tracking software, you can
also write a _custom processor_ to convert between the existing system and
Backstage's descriptor format. This is documented in
[External Integrations](external-integrations/index.md).

### Processor configuration

You can configure processors under the `catalog.processorOptions` key. You can define
options for each processor by its name. With the processor options you can disable
a processor or set its priority.

```yaml
catalog:
  processorOptions:
    processorName:
      disabled: false # Defaults to false
      priority: 100
```

The priority is a number defining the order in which processors are executed. The lower the number,
the higher the priority. The default priority is `20`.

## Provider configuration

It's possible to also disable entity providers using the config. You can configure providers
under the `catalog.providerOptions` key. The key is the provider name.

```yaml
catalog:
  providerOptions:
    providerName:
      disabled: true
```

## Catalog Rules

By default, the catalog will only allow the ingestion of entities with the kind
`Component`, `API`, and `Location`. In order to allow entities of other kinds to
be added, you need to add rules to the catalog. Rules are added either in a
separate `catalog.rules` key or added to statically configured locations.

For example, given the following configuration:

```yaml
catalog:
  rules:
    - allow: [Component, API, Location, Template]

  locations:
    - type: url
      target: https://github.com/org/example/blob/master/org-data.yaml
      rules:
        - allow: [Group]
```

We are able to add entities of kind `Component`, `API`, `Location`, or
`Template` from any location, and `Group` entities from the `org-data.yaml`,
which will also be read as a statically configured location.

Note that if the `catalog.rules` key is present it will replace the default
value, meaning that you need to add rules for the default kinds if you want
those to still be allowed.

The following configuration will reject any kind of entities from being added to
the catalog:

```yaml
catalog:
  rules: []
```

## Readonly mode

Processors provide a good way to automate the ingestion of entities when combined
with [Static Location Configuration](#static-location-configuration) or a
discovery processor like
[GitHub Discovery](../../integrations/github/discovery.md). To enforce the usage of
processors to locate entities we can configure the catalog into `readonly` mode.
This configuration disables registering and deleting locations with the catalog APIs.

```yaml
catalog:
  readonly: true
```

> **Note that any plugin relying on the catalog API for creating, updating, and
> deleting entities will not work in this mode.**

Deleting an entity by UUID, `DELETE /entities/by-uid/:uid`, is allowed when using this mode. It may be rediscovered as noted in [explicit deletion](life-of-an-entity.md#explicit-deletion).

A common use case for this configuration is when organizations have a remote
source that should be mirrored into Backstage. To make Backstage a mirror of
this remote source, users cannot also register new entities with e.g. the
[catalog-import](https://github.com/backstage/backstage/tree/master/plugins/catalog-import)
plugin.

## Location analysis permissions

The catalog location analysis endpoint invokes configured location analyzers,
which may use configured source control integrations and run parts of the
catalog processing pipeline in dry-run mode. When the permission system is
enabled, callers must be granted `catalog.location.analyze`.

Analysis may read through configured integrations and the `UrlReaderService`,
which operate in a service context. Grant the permission to users who should be
able to inspect those sources, and keep `backend.reading.allow` scoped according
to the [Backstage threat model](../../overview/threat-model.md#common-backend-configuration).

## Automatic removal of orphaned entities

Entities can become orphaned through multiple means, such as when a catalog-info YAML file is moved from one place to another in the version control system without updating the registration in the catalog. The default behavior is to automatically remove orphaned entities. You can read more about orphaned entities [here](life-of-an-entity.md#orphaning).

However, if you wish to keep orphaned entities, you can use the following configuration, and automatic cleanup will be disabled.

```yaml
catalog:
  orphanStrategy: keep
```

## Automatic removal of entities from orphaned entity providers

By default, if an entity provider which has provided entities to the catalog is no longer configured, then the entities it provided will be automatically removed.

To keep these entities instead, you can use the following configuration.

```yaml
catalog:
  orphanProviderStrategy: keep
```

If you have had providers installed in the past that ingested entities into the catalog that you want to keep, the recommendation is to add the provider back to the catalog. If you don’t want the provider to run, you can schedule it with a very large interval.

## Processing Interval

The [processing loop](./life-of-an-entity.md#processing) is
responsible for running your registered processors on all entities, on a certain
interval. That interval can be configured with the `processingInterval`
app-config parameter.

```yaml
catalog:
  processingInterval: { minutes: 45 }
```

The value is a duration object, that has one or more of the fields `years`,
`months`, `weeks`, `days`, `hours`, `minutes`, `seconds`, and `milliseconds`.
You can combine them, for example as `{ hours: 1, minutes: 15 }` which
essentially means that you want the processing loop to visit entities roughly
once every 75 minutes.

Note that this is only a suggested minimum, and the actual interval may be
longer. Internally, the catalog will scale up this number by a small factor and
choose random numbers in that range to spread out the load. If the catalog is
overloaded and cannot process all entities during the interval, the time taken
between processing runs of any given entity may also be longer than specified
here.

Setting this value too low risks exhausting rate limits on external systems that
are queried by processors, such as version control systems housing catalog-info
files.

## Stitching

[Stitching](./life-of-an-entity.md#stitching) finalizes entities asynchronously via a worker queue. You can tune the following parameters under `catalog.stitchingStrategy`:

- `pollingInterval` - the interval between polling for entities that need stitching
- `stitchTimeout` - the lease duration before unfinished stitching work can be reclaimed

Failed stitch attempts remain queued and are retried. After consecutive failures,
the lease assigned on acquisition grows quadratically: the configured timeout is
multiplied by the square of one plus the failure count, capped at one hour before
adding up to 10% jitter. A configured timeout longer than one hour remains the
minimum. Initial attempts use the configured timeout without jitter. Process
restarts or expired leases alone do not increase the failure count.

A new stitch request resets the failure count without shortening an existing
lease. If it arrives during an attempt, that attempt makes the new request
eligible when it finishes or fails. Errors continue to be logged; failed work is
never discarded because of its retry count.

These parameters accept a duration object, similar to the `processingInterval` parameter.

```yaml title="app-config.yaml"
catalog:
  stitchingStrategy:
    pollingInterval: { seconds: 1 }
    stitchTimeout: { minutes: 1 }
```

Both durations must be greater than zero; invalid values prevent the catalog
from starting. The defaults are one second between polls and a one-minute lease.
Lease expiry allows another worker to reclaim unfinished work. It does not
cancel the original attempt or impose a database query timeout.

## Subscribing to Catalog Errors

Catalog errors are published to the [events plugin](https://github.com/backstage/backstage/tree/master/plugins/events-node): `@backstage/plugin-events-node`. You can subscribe to events and respond to errors, for example you may wish to log them.

The first step is to add the events backend plugin to your Backstage application. Navigate to your Backstage application directory and add the plugin package.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend
```

Now you can install the events backend plugin in your backend.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
```

### Logging Errors

If you want to log catalog errors you can install the `@backstage/plugin-catalog-backend-module-logs` module.

Install the catalog logs module.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-logs
```

Add the module to your backend.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-logs'));
```

This will log errors with a level of `warn`.

You should now see logs as the catalog emits events. Example:

```log
[1] 2024-06-07T00:00:28.787Z events warn Policy check failed for user:default/guest; caused by Error: Malformed envelope, /metadata/tags must be array entity=user:default/guest location=file:/Users/foobar/code/backstage-demo-instance/examples/org.yaml
```

### Custom Error Handling

If you wish to handle catalog errors with specific logic different from logging the errors the following should help you get started. For example, you may wish to send a notification or create a ticket for someone to investigate.

Create a backend module that subscribes to the catalog error events. The topic is `experimental.catalog.errors`.

```ts title="packages/backend/src/index.ts"
import { CATALOG_ERRORS_TOPIC } from '@backstage/plugin-catalog-backend';
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { eventsServiceRef, EventParams } from '@backstage/plugin-events-node';

interface EventsPayload {
  entity: string;
  location?: string;
  errors: Error[];
}

interface EventsParamsWithPayload extends EventParams {
  eventPayload: EventsPayload;
}

const eventsModuleCatalogErrors = createBackendModule({
  pluginId: 'events',
  moduleId: 'catalog-errors',
  register(env) {
    env.registerInit({
      deps: {
        events: eventsServiceRef,
        logger: coreServices.logger,
      },
      async init({ events, logger }) {
        events.subscribe({
          id: 'catalog',
          topics: [CATALOG_ERRORS_TOPIC],
          async onEvent(params: EventParams): Promise<void> {
            const event = params as EventsParamsWithPayload;
            const { entity, location, errors } = event.eventPayload;
            // Add custom logic here for responding to errors
            for (const error of errors) {
              logger.warn(error.message, {
                entity,
                location,
              });
            }
          },
        });
      },
    });
  },
});
```

Now install your module.

```ts title="packages/backend/src/index.ts"
backend.add(eventsModuleCatalogErrors);
```

## Reacting to entity changes

:::note

This feature is experimental, and its API may change.

:::

Backend modules can receive the refs of entities as they're created, updated, or deleted. Changes are handed out in batches, each with the following shape:

```json
{ "entityRefs": ["component:default/a", "api:default/b"] }
```

A batch tells you which entities changed, not what changed. Read the entities from the catalog to get their current state. An entity that isn't found has been deleted. Keep the following in mind:

- Delivery is at least once. A batch that fails is handed out again later, with increasing delays while it keeps failing, so an entity can be delivered more than once, and batches can overlap.
- Rapid changes to the same entity can be combined into a single change.
- A new consumer starts from the latest change when the catalog first starts with it, so existing entities aren't delivered.
- Changes are checked for every couple of seconds, so they arrive with a short delay.

Because you always read the current state, the order in which batches arrive and any duplicates don't matter.

### Publishing changes to Google Pub/Sub

The `@backstage/plugin-catalog-backend-module-gcp` package can publish each batch as a message to a Google Pub/Sub topic. A batch only counts as handled once Pub/Sub has accepted its message, so no changes are lost if publishing fails.

Install the module:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-gcp
```

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-gcp'));
```

Then configure the target topic. The module only publishes changes when this is configured, and only sets up its GKE entity provider when `catalog.providers.gcp.gke` is configured.

```yaml title="app-config.yaml"
catalog:
  changes:
    googlePubSubPublisher:
      targetTopicName: projects/my-project/topics/catalog-entity-changes
      # Optional attributes to add to every message
      messageAttributes:
        source: backstage
```

### Writing your own consumer

To handle changes yourself, add a consumer through the entity changes extension point:

```ts title="packages/backend/src/index.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogEntityChangesExtensionPoint } from '@backstage/plugin-catalog-node/alpha';

const catalogModuleMyEntityChanges = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'my-entity-changes',
  register(reg) {
    reg.registerInit({
      deps: { entityChanges: catalogEntityChangesExtensionPoint },
      async init({ entityChanges }) {
        entityChanges.addConsumer({
          id: 'my-entity-changes',
          async consume({ entityRefs }, { signal }) {
            // Resolve only once the batch has been handled. If this throws,
            // the batch is handed out again later.
            signal.throwIfAborted();
          },
        });
      },
    });
  },
});

backend.add(catalogModuleMyEntityChanges);
```

Batches are handed out one at a time, normally by one instance of the catalog at a time. The catalog keeps track of how far each consumer has read under its `id`, so changing the ID makes the consumer start over from the latest change.

The `signal` passed to `consume` is only for unusual circumstances: it aborts when the backend shuts down, or when a call has taken so long that another instance may take over. It's safe to just call `signal.throwIfAborted()`. When it aborts, the catalog gives up on the call and hands out the same changes again later, so a call that keeps going after that can overlap with later calls.

## OpenAPI and AsyncAPI Placeholder Support

The **OpenAPI Catalog Backend Module** registers a JSON Schema placeholder resolver for the `openapi` (and `asyncapi`) placeholder keys. This enables you to use `$openapi` and `$asyncapi` references in your catalog entities, while having all underlying `$ref` pointers resolved and bundled as part of the schema processing.

### Installation

1. Add the package to your backend:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-openapi
```

2. Register the module in your backend:

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-openapi'));
```

### Usage

To trigger the `$ref` resolution, use the `$openapi` (or `$asyncapi`) placeholder in your catalog entity definition:

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: example
  description: Example API
spec:
  type: openapi
  lifecycle: production
  owner: team
  definition:
    $openapi: ./spec/openapi.yaml # by using $openapi Backstage will now resolve all $ref instances
```

## Backstage OpenAPI Module

As Backstage increasingly uses OpenAPI to define its core APIs (such as the Catalog and Scaffolder), discovering and interacting with these APIs is essential for integrating external tools.

You can install the **Backstage OpenAPI Module** to easily expose the OpenAPI specifications for your Backstage instance plugins directly into the catalog.

### Installation

1. Install the module in your backend:

```bash
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-backstage-openapi
```

2. Register the module in your backend:

```ts title="packages/backend/src/index.ts"
backend.add(
  import('@backstage/plugin-catalog-backend-module-backstage-openapi'),
);
```

3. Add the configuration to your `app-config.yaml`:

```yaml title="app-config.yaml"
catalog:
  providers:
    backstageOpenapi:
      plugins:
        - catalog
        - scaffolder
      # Optional configuration:
      # definitionFormat controls how generated definitions are serialized.
      # Supported values: 'json' (default) or 'yaml'.
      # definitionFormat: json
      # entityOverrides can be used to override parts of the produced entities.
      # For example, to add a tag to all generated APIs:
      # entityOverrides:
      #   metadata:
      #     tags:
      #       - from-openapi
```
