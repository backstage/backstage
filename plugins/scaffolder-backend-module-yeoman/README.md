# @backstage/plugin-scaffolder-backend-module-yeoman

This package adds the `run:yeoman` action to the Scaffolder backend, which runs
an installed [Yeoman](https://yeoman.io/) generator against the template
workspace.

## Installation

From your Backstage root directory, install the package in your backend:

```sh
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-yeoman
```

Then register it in `packages/backend/src/index.ts`:

```ts
backend.add(import('@backstage/plugin-scaffolder-backend-module-yeoman'));
```

See the [Yeoman Scaffolder action documentation](https://backstage.io/docs/features/software-templates/yeoman)
for generator setup, action inputs, and a full template example.
