---
id: collators
title: Collators
description: Indexing your Backstage content with collators
---

Backstage includes 3 [collators](./concepts.md#collators) for the [Catalog](#catalog), [TechDocs](#techdocs), and [Stack Overflow](#stack-overflow). The Catalog and TechDocs collators are installed by default. There's also some from the [Backstage Community](#community-collators) too!

## Catalog

The Catalog collator will index all the Entities in your Catalog. It is installed by default but if you need to add it manually here's how.

First we add the plugin into your backend app:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-catalog
```

Then add the following line:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// Other plugins...

// search plugin
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-catalog'));
/* highlight-add-end */

backend.start();
```

### Configuring the Catalog Collator

The following sections outlines the available configurations for this collator.

#### Scheduling

The default schedule for the Catalog Collator is to run every 10 minutes, you can provide your own schedule by adding it to your config:

```yaml title="app-config.yaml
search:
  collators:
    catalog:
      schedule: # same options as in SchedulerServiceTaskScheduleDefinition
        # supports cron, ISO duration, "human duration" as used in code
        initialDelay: { seconds: 90 }
        # supports cron, ISO duration, "human duration" as used in code
        frequency: { hours: 6 }
        # supports ISO duration, "human duration" as used in code
        timeout: { minutes: 3 }
```

#### Filtering

You may wish to collate specific subsets of entities in your Catalog, this can be accomplished using the `filter` configuration option. Here's a basic example:

```yaml title"app-config.yaml"
search:
  collators:
    catalog:
      filter:
        kind: ['component', 'api']
        spec.lifecycle: production
```

The above example will only collate entities that are `kind` equal to `component` or `api` AND have a `spec.lifecycle` set to `production`

You can also apply a more advanced filter like this:

```yaml title"app-config.yaml"
search:
  collators:
    catalog:
      filter:
        - kind: ['API']
          spec.type: openapi
        - kind: ['Component']
          spec.lifecycle: experimental
```

Now with this example it will collate all entities that are `kind` equal to `api` with a `spec.type` equal to `openapi` OR all entities that are `kind` equal to `component` AND have a `spec.lifecycle` set to `experimental`

:::tip

The filter configuration is implemented using the `EntityFilterQuery` syntax. The [reference documentation on `EntityFilterQuery`](https://backstage.io/api/stable/types/_backstage_catalog-client.index.EntityFilterQuery.html) provides more details.

:::

## TechDocs

The TechDocs collator will index all the TechDocs in your Catalog. It is installed by default but if you need to add it manually here's how.

First we add the plugin into your backend app:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-techdocs
```

Then add the following line:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// Other plugins...

// search plugin
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-techdocs'));
/* highlight-add-end */

backend.start();
```

### Configuring the TechDocs Collator

The default schedule for the TechDocs Collator is to run every 10 minutes, you can provide your own schedule by adding it to your config:

```yaml title="app-config.yaml
search:
  collators:
    techdocs:
      schedule: # same options as in SchedulerServiceTaskScheduleDefinition
        # supports cron, ISO duration, "human duration" as used in code
        initialDelay: { seconds: 90 }
        # supports cron, ISO duration, "human duration" as used in code
        frequency: { hours: 6 }
        # supports ISO duration, "human duration" as used in code
        timeout: { minutes: 3 }
```

When `techdocs.experimentalTechdocsPermissions` is enabled, TechDocs search results are filtered at query time using `techdocs.entity.read`. See [how to restrict access to TechDocs](../techdocs/how-to-guides.md#how-to-restrict-access-to-techdocs-using-permissions).

### Filtering through the catalog collator

The TechDocs collator by default filters through catalog entities where the annotation `metadata.annotations.backstage.io/techdocs-ref` exists. If you wish to further filter out entities, there are two ways to do so through the `techDocsCollatorEntityFilterExtensionPoint`.

```typescript
export const exampleCustomCatalogFiltering = createBackendModule({
  pluginId: 'search',
  moduleId: 'search-techdocs-collator-entity-filter',
  register(reg) {
    reg.registerInit({
      deps: {
        customCollatorFilter: techDocsCollatorEntityFilterExtensionPoint,
      },
      async init({ customCollatorFilter }) {
        /* filtering by catalog params */
        customCollatorFilter.setCustomCatalogApiFilters([
          { kind: ['API', 'Component', ...] },
          { metadata: ['...more filters'] },
        ]);

        /* filtering by a custom function */
        customCollatorFilter.setEntityFilterFunction((entities: Entity[]) =>
          entities.filter(
            entity => entity.metadata?.annotations?.abc === 'xyz',
          ),
        );
      },
    });
  },
});
```

## Stack Overflow

The Stack Overflow collator indexes questions from the [Stack Overflow API](https://api.stackexchange.com/docs/questions) so that your developers can find them alongside the rest of your Backstage content. Unlike the Catalog and TechDocs collators, this one is not installed by default.

First we add the plugin into your backend app:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-stack-overflow-collator
```

Then add the following line:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// Other plugins...

// search plugin
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(
  import('@backstage/plugin-search-backend-module-stack-overflow-collator'),
);
/* highlight-add-end */

backend.start();
```

### Configuring the Stack Overflow collator

This collator reads its settings from the `stackoverflow` key in your configuration. The following sections outline the available options.

#### Connecting to Stack Overflow

The collator uses the public Stack Overflow API at `https://api.stackexchange.com/2.3` unless you set a different `baseUrl`:

```yaml title="app-config.yaml"
stackoverflow:
  baseUrl: https://api.stackexchange.com/2.3
```

Set `baseUrl` to your own address if you run an internal Stack Overflow instance.

#### Stack Overflow for Teams

A private instance or a private Stack Overflow Team needs either an API key or a Personal Access Token (PAT). To create these credentials, see [Stack Overflow's help page for the Teams API](https://stackoverflow.help/en/articles/4385859-stack-overflow-for-teams-api).

The API key approach remains the default:

```yaml title="app-config.yaml"
stackoverflow:
  baseUrl: https://api.stackexchange.com/2.2
  apiKey: $STACK_OVERFLOW_API_KEY
  apiAccessToken: $STACK_OVERFLOW_API_ACCESS_TOKEN
```

To use the 2.3 API and its PAT authentication model, pass the team name and the PAT in `apiAccessToken`, and point `baseUrl` at the Teams API:

```yaml title="app-config.yaml"
stackoverflow:
  baseUrl: https://api.stackoverflowteams.com/2.3
  teamName: $STACK_OVERFLOW_TEAM_NAME
  apiAccessToken: $STACK_OVERFLOW_API_ACCESS_TOKEN
```

For background on why the 2.3 API reuses the `apiAccessToken` field for the PAT, see [issue #15770](https://github.com/backstage/backstage/issues/15770).

#### Scheduling

The default schedule for the Stack Overflow collator is to run every 10 minutes, you can provide your own schedule by adding it to your config:

```yaml title="app-config.yaml"
stackoverflow:
  schedule: # same options as in SchedulerServiceTaskScheduleDefinition
    # supports cron, ISO duration, "human duration" as used in code
    initialDelay: { seconds: 90 }
    # supports cron, ISO duration, "human duration" as used in code
    frequency: { hours: 6 }
    # supports ISO duration, "human duration" as used in code
    timeout: { minutes: 3 }
```

#### Request parameters

The `requestParams` option controls which questions the collator asks for. It defaults to `order: desc` and `sort: activity`, and adds `site: stackoverflow` when you use the default `baseUrl`:

```yaml title="app-config.yaml"
stackoverflow:
  requestParams:
    tagged: [backstage]
    site: stackoverflow
    pagesize: 100
```

:::caution
The `site` parameter is only applied for you when `baseUrl` is left at its default. If you set `baseUrl` to another address, such as the 2.2 API, set `site` yourself.
:::

:::tip
For the public Stack Overflow API, the supported parameters are listed under [`Usage of /questions GET`](https://api.stackexchange.com/docs/questions).
:::

<details>
  <summary>Wiring the collator with `IndexBuilder`</summary>

If your backend still registers collators through an `IndexBuilder` rather than the backend system, add the factory directly. Work through the [search getting started guide](./getting-started.md) first.

```ts title="packages/backend/src/plugins/search.ts"
indexBuilder.addCollator({
  schedule,
  factory: StackOverflowQuestionsCollatorFactory.fromConfig(env.config, {
    logger: env.logger,
    requestParams: {
      tagged: ['backstage'],
      site: 'stackoverflow',
      pagesize: 100,
    },
  }),
});
```

</details>

## Community Collators

Here are some of the known search collators available from the Backstage Community:

- [`@backstage-community/plugin-search-backend-module-explore`](https://github.com/backstage/community-plugins/tree/main/workspaces/explore/plugins/search-backend-module-explore): indexes content from the [Explore plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/explore/plugins/explore).
- [`@backstage-community/search-backend-module-adr`](https://github.com/backstage/community-plugins/tree/main/workspaces/adr/plugins/search-backend-module-adr): indexes content from the [ADR plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/adr/plugins/adr).
- [`@backstage-community/plugin-search-backend-module-announcements`](https://github.com/backstage/community-plugins/tree/main/workspaces/announcements/plugins/search-backend-module-announcements): indexes content from the [Announcements plugin](https://github.com/backstage/community-plugins/tree/main/workspaces/announcements/plugins/announcements).
- [`@backstage-community/plugin-search-backend-module-azure-devops`](https://github.com/backstage/community-plugins/tree/main/workspaces/azure-devops/plugins/search-backend-module-azure-devops): indexes wiki documents from Azure DevOps.
- [`@backstage-community/plugin-search-backend-module-confluence-collator`](https://github.com/backstage/community-plugins/tree/main/workspaces/confluence/plugins/search-backend-module-confluence-collator): indexes content from Confluence.
- [`@backstage-community/plugin-search-backend-module-github-discussions`](https://github.com/backstage/community-plugins/tree/main/workspaces/github/plugins/search-backend-module-github-discussions): indexes content from GitHub Discussions.
- [`@backstage-community/plugin-search-backend-module-report-portal`](https://github.com/backstage/community-plugins/tree/main/workspaces/report-portal/plugins/search-backend-module-report-portal): indexes content from ReportPortal.

## Custom collators

To learn how to create your own collator, see the [Writing Custom Collators](./custom-collators.md) guide.
