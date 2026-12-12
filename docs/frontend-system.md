> For the complete documentation index, see [llms.txt](/llms.txt)

# The Frontend System

> The Frontend System

## Status

The new frontend system framework is stable as of version 1.0 of these packages:

- `@backstage/frontend-plugin-api`
- `@backstage/frontend-app-api`
- `@backstage/frontend-test-utils`
- `@backstage/frontend-dev-utils`

Their public APIs follow the [package versioning policy](https://backstage.io/docs/overview/versioning-policy.md#package-versioning-policy).
APIs marked `@alpha` or `@beta`, including exports from `/alpha` entry points,
retain their existing stability levels. `@backstage/frontend-defaults` remains
at version 0.x. Other packages, including compatibility and dynamic feature
loading packages, retain their own versions and stability levels.

We recommend migrating your frontend apps and plugins to the new frontend system.
See the [app migration guide](https://backstage.io/docs/frontend-system/building-apps/migrating.md) and the
[plugin migration guide](https://backstage.io/docs/frontend-system/building-plugins/migrating.md).

You can find an example app setup in the [`app` package](https://github.com/backstage/backstage/tree/master/packages/app).
