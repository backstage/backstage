---
id: catalog-graph
title: Visualizing Entity Relations
description: Explore and configure entity relation graphs in the Software Catalog
---

Backstage ships with `@backstage/plugin-catalog-graph` in `create-app` templates so users can inspect how catalog entities connect through ownership, grouping, dependencies, and API relationships.

For guidance on modeling entities and relations in the catalog itself, see [Creating the Catalog Graph](./creating-the-catalog-graph.md).

The plugin provides two UI features:

- **Relations card** (`entity-card:catalog-graph/relations`): Shown on entity pages by default, displaying directly related entities with a **View graph** link to the full viewer.

  ![Entity relations card showing directly related entities on an entity page](../../assets/software-catalog/catalog-graph-entity-relations-card.png)

- **Catalog graph page** (`page:catalog-graph`): A standalone interactive viewer at `/catalog-graph` where users can click through entities and filter by kind, relation, depth, and layout. When opened without any root entities, the page shows a short prompt instead of the filters and graph.

  ![Catalog graph page showing interactive entity relation viewer with filters](../../assets/software-catalog/catalog-graph-entity-relations-page.png)

## Configuring the Relations Card

Customize the entity page card under `app.extensions` using `entity-card:catalog-graph/relations`:

```yaml title="app-config.yaml"
app:
  extensions:
    - entity-card:catalog-graph/relations:
        config:
          title: 'Entities Relations Graph'
          maxDepth: 1
          direction: LR
          relations:
            - ownedBy
            - ownerOf
            - dependsOn
            - dependencyOf
```

| Key              | Type                                           | Default             | Description                                                                                       |
| ---------------- | ---------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------- |
| `title`          | `string`                                       | `'Relations'`       | Card heading text.                                                                                |
| `height`         | `number`                                       | -                   | Fixed height for the graph container.                                                             |
| `kinds`          | `string[]`                                     | -                   | Limits which entity [kinds](./descriptor-format.md#contents) appear in the graph.                 |
| `relations`      | `string[]`                                     | -                   | Limits which entity [relations](./well-known-relations.md) appear in the graph.                   |
| `relationPairs`  | `[string, string][]`                           | All known pairs     | Pairs of inverse relations to merge into one line (for example, `['dependsOn', 'dependencyOf']`). |
| `maxDepth`       | `number`                                       | `1`                 | Maximum number of relation hops from the current entity.                                          |
| `unidirectional` | `boolean`                                      | `true`              | Shows only relations pointing away from the root entity.                                          |
| `mergeRelations` | `boolean`                                      | `true`              | Merges inverse relation pairs into a single edge.                                                 |
| `showArrowHeads` | `boolean`                                      | `false`             | Draws arrowheads on edges.                                                                        |
| `direction`      | `'TB' \| 'BT' \| 'LR' \| 'RL'`                 | `'LR'`              | Graph layout direction.                                                                           |
| `zoom`           | `'enabled' \| 'disabled' \| 'enable-on-click'` | `'enable-on-click'` | Zoom behavior for the card graph.                                                                 |
| `curve`          | `'curveStepBefore' \| 'curveMonotoneX'`        | `'curveMonotoneX'`  | Line curve generator used for edges.                                                              |

## Configuring the Catalog Graph Page

Customize the standalone viewer at `/catalog-graph` under `app.extensions` using `page:catalog-graph`. Filter options set here act as the initial state when users open the page without query parameters:

```yaml title="app-config.yaml"
app:
  extensions:
    - page:catalog-graph:
        config:
          selectedKinds:
            - component
            - system
            - api
          maxDepth: 2
          showFilters: true
          direction: LR
```

The page supports all of the graph options from the card table above except `title` and `height` (with `maxDepth` defaulting to unlimited and `zoom` always `'enabled'`), plus:

| Key                 | Type       | Default | Description                                |
| ------------------- | ---------- | ------- | ------------------------------------------ |
| `selectedKinds`     | `string[]` | -       | Kinds selected by default in the filter.   |
| `selectedRelations` | `string[]` | -       | Relations selected by default.             |
| `rootEntityRefs`    | `string[]` | `[]`    | Default root entity references to display. |
| `showFilters`       | `boolean`  | `true`  | Whether the filter sidebar starts open.    |

## Disabling Extensions or Scoping by Environment

Both the card and the page are enabled by default. To turn either off in `app-config.yaml`:

```yaml title="app-config.yaml"
app:
  extensions:
    - entity-card:catalog-graph/relations: false
    - page:catalog-graph: false
```

You can also include or exclude the package for a specific [environment](../../conf/writing.md#configuration-files):

```yaml title="app-config.local.yaml"
app:
  packages:
    exclude:
      - '@backstage/plugin-catalog-graph'
```

See [Feature Discovery](../../frontend-system/architecture/10-app.md#feature-discovery) for more `app.packages` options.

## Route Bindings

The plugin exposes a `catalogGraph` route ref and an external `catalogEntity` route ref (bound to `catalog.catalogEntity` by default). You can rebind either in `app-config.yaml`:

```yaml title="app-config.yaml"
app:
  routes:
    bindings:
      # Point another plugin's external route to the catalog graph page
      my-plugin.someExternalRoute: catalog-graph.catalogGraph
      # Or point entity links from the graph to a custom entity page route
      catalog-graph.catalogEntity: my-plugin.customEntityRoute
```

See [Binding External Route References](../../frontend-system/architecture/36-routes.md#binding-external-route-references) for details.

## Custom Relations

For relations that are already emitted by the catalog, you can control which ones appear and how inverse pairs are merged using `relations` and `relationPairs` in `app-config.yaml`:

```yaml title="app-config.yaml"
app:
  extensions:
    - entity-card:catalog-graph/relations:
        config:
          relationPairs:
            - ['dependsOn', 'dependencyOf']
            - ['myRelationOf', 'myRelationFor']
```

If you want custom relations registered globally with the graph filters (and optionally hidden by default), override `api:catalog-graph` in a frontend module using `ApiBlueprint`:

```ts title="packages/app/src/modules/catalogGraphModule.ts"
import {
  ApiBlueprint,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';
import {
  ALL_RELATION_PAIRS,
  ALL_RELATIONS,
  catalogGraphApiRef,
  DefaultCatalogGraphApi,
} from '@backstage/plugin-catalog-graph';

export default createFrontendModule({
  pluginId: 'catalog-graph',
  extensions: [
    ApiBlueprint.make({
      params: defineParams =>
        defineParams({
          api: catalogGraphApiRef,
          deps: {},
          factory: () =>
            new DefaultCatalogGraphApi({
              knownRelations: [
                ...ALL_RELATIONS,
                'myRelationOf',
                'myRelationFor',
              ],
              knownRelationPairs: [
                ...ALL_RELATION_PAIRS,
                ['myRelationOf', 'myRelationFor'],
              ],
              defaultRelationTypes: {
                exclude: ['myRelationOf', 'myRelationFor'],
              },
            }),
        }),
    }),
  ],
});
```

See [Extension Overrides](../../frontend-system/architecture/25-extension-overrides.md) for where to register modules and how to replace the card or page extensions completely.
