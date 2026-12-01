# Catalog Backend Module to resolve $refs in yaml documents

This is an extension module to the Catalog backend, providing extensions to resolve $refs in yaml documents.

With this you can split your yaml documents into multiple files and reference them. They will be bundled, using an UrlReader, during processing and stored as a single specification.

This is useful for OpenAPI and AsyncAPI specifications.

## Installation

### Install the package

```bash
# From your Backstage root directory
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-openapi
```

### Adding the plugin to your `packages/backend`

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-openapi'));
```

This registers the `jsonSchemaRefPlaceholderResolver` for the `openapi` and `asyncapi` placeholder keys, so you can use `$openapi` and `$asyncapi` in your API entity definitions.

## Documentation

See [OpenAPI and AsyncAPI $ref Resolution](https://backstage.io/docs/features/software-catalog/openapi-asyncapi-refs)
for usage, example entities, and setup for the old backend system.
