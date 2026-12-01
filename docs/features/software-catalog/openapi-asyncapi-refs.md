---
id: openapi-asyncapi-refs
title: OpenAPI and AsyncAPI $ref Resolution
sidebar_label: OpenAPI and AsyncAPI $refs
description: Split OpenAPI and AsyncAPI definitions across multiple files and have the Software Catalog bundle them
---

The `@backstage/plugin-catalog-backend-module-openapi` package lets you split
your YAML API definitions into multiple files and reference them with `$ref`.
When the catalog processes an entity, the referenced files are fetched using the
[UrlReader](../../backend-system/core-services/url-reader.md) and bundled into a
single specification that is stored on the entity.

This is mainly useful for OpenAPI and AsyncAPI specifications, but the resolver
works for any YAML document that uses `$ref` pointers.

## Installation

Install the module in your backend package:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-openapi
```

Then register it in your backend:

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-openapi'));
```

The module registers a placeholder resolver for the `openapi` and `asyncapi`
placeholder keys.

## Usage

Use the `$openapi` placeholder for OpenAPI specifications, or `$asyncapi` for
AsyncAPI specifications, in the definition of your `API` entity. All `$ref`
instances in the referenced file are then resolved and bundled.

```yaml title="catalog-info.yaml"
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
    $openapi: ./spec/openapi.yaml # $ref instances in this file are resolved
```

The path is resolved relative to the location of the entity descriptor, and can
also be an absolute URL that one of your configured
[integrations](../../integrations/index.md) can read.

## Old backend system

If your backend has not been migrated to the
[new backend system](../../backend-system/index.md), register the placeholder
resolver on the catalog builder in `packages/backend/src/plugins/catalog.ts`
instead:

```ts title="packages/backend/src/plugins/catalog.ts"
import { jsonSchemaRefPlaceholderResolver } from '@backstage/plugin-catalog-backend-module-openapi';

builder.setPlaceholderResolver('openapi', jsonSchemaRefPlaceholderResolver);
builder.setPlaceholderResolver('asyncapi', jsonSchemaRefPlaceholderResolver);
```

The entity definition is the same as shown in the usage section above.

### OpenApiRefProcessor

:::caution Deprecated
`OpenApiRefProcessor` is deprecated. Use the placeholder resolver instead.
:::

If you still rely on the processor, add it to the catalog builder:

```ts title="packages/backend/src/plugins/catalog.ts"
builder.addProcessor(
  OpenApiRefProcessor.fromConfig(env.config, {
    logger: env.logger,
    reader: env.reader,
  }),
);
```
