# @backstage/plugin-signals-node

Welcome to the Node.js library package for the signals plugin!

Signals plugin allows backend plugins to publish messages to frontend plugins.

## Installation

Add the signals backend to `packages/backend/src/index.ts` to allow connections from the frontend:

```ts
backend.add(import('@backstage/plugin-signals-backend'));
```

Then add this package as a dependency of the backend plugin or module that publishes signals:

```bash
# From your Backstage root directory
yarn --cwd plugins/my-plugin-backend add @backstage/plugin-signals-node
```

## Documentation

See [Sending Signals from the Backend](https://backstage.io/docs/notifications/signals)
for how to publish signals from your plugin and receive them in the frontend.
