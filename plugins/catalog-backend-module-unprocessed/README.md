# @backstage/plugin-catalog-backend-module-unprocessed

This catalog-backend module adds support for viewing unprocessed entities. An unprocessed entity is one that doesn't show up in the catalog.

A distinction is made between `failed` and `pending` entities.

A `failed` entity has a validation error that breaks processing.

A `pending` entity is still awaiting publication. Other candidates for a reference with a live winner are not pending.

On catalogs with the new candidate schema, direct deletion through this module returns HTTP 403. Remove the entity at its source so the catalog can clean up related entities.

## Installation

```shell
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-unprocessed
```

In `packages/backend/src/index.ts` add the module:

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend-module-unprocessed'));
```

## Documentation

See the [Backstage documentation](https://backstage.io/docs/features/software-catalog/unprocessed-entities) for configuration and usage instructions.
