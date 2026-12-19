---
id: signals
title: Sending Signals from the Backend
sidebar_label: Signals
description: How to publish signals from backend plugins to the frontend with the signals node library
---

Signals let backend plugins push messages to the frontend in near real-time. The `@backstage/plugin-signals-node` package provides the `SignalsService` that backend plugins and modules use to publish these messages. The [Notifications](./index.md) plugin uses the same mechanism to announce new notifications.

Signals are delivered over a WebSocket connection that the signals backend plugin maintains with each signed-in user's browser. The signals node library publishes to the events system, and the signals backend forwards the messages to the connected clients.

## Installation

Install the signals backend plugin to allow connections from the frontend, and add it to your backend in `packages/backend/src/index.ts`:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-signals-backend
```

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-signals-backend'));
```

To publish signals from your own backend plugin or module, add `@backstage/plugin-signals-node` as a dependency of that package:

```bash title="From your plugin directory"
yarn --cwd plugins/my-plugin-backend add @backstage/plugin-signals-node
```

## Publishing signals

Add `signalsServiceRef` as a dependency of your plugin or module to get access to the `SignalsService`:

```ts title="plugins/my-plugin-backend/src/plugin.ts"
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { signalsServiceRef } from '@backstage/plugin-signals-node';

export const myPlugin = createBackendPlugin({
  pluginId: 'my-plugin',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        signals: signalsServiceRef,
      },
      async init({ httpRouter, signals }) {
        httpRouter.use(
          await createRouter({
            signals,
          }),
        );
      },
    });
  },
});
```

The service has a single method, `publish`, which takes the following fields:

| Field        | Description                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `recipients` | Who receives the signal. Use `{ type: 'broadcast' }` for all subscribers, or `{ type: 'user', entityRef }` for one user, where `entityRef` can also be a list of refs. |
| `channel`    | The name of the channel that subscribers listen to. Use a name that is unique to your plugin.                                                                          |
| `message`    | A JSON object with the payload of the signal.                                                                                                                          |

For example, to send a message to every subscriber:

```ts
await signals.publish({
  recipients: { type: 'broadcast' },
  channel: 'my-plugin',
  message: {
    message: 'hello world',
  },
});
```

To send a message to a single user:

```ts
await signals.publish({
  recipients: { type: 'user', entityRef: 'user:default/user1' },
  channel: 'my-plugin',
  message: {
    message: 'hello user1',
  },
});
```

`publish` accepts a type parameter for the message, which lets you share the message type between your backend and frontend packages.

## Receiving signals in the frontend

To receive signals in a frontend plugin, subscribe to the same channel with the `useSignal` hook from `@backstage/plugin-signals-react`. See [Using signals in your own plugin](./usage.md#using-signals-in-your-own-plugin) for an example.

## Using the events service directly

Signals are published to the `signals` topic of the events system, so you can also publish them with the `EventsService` from `@backstage/plugin-events-node`. Inject it into your plugin or module with `eventsServiceRef`, in the same way as `signalsServiceRef` above:

```ts
import { eventsServiceRef } from '@backstage/plugin-events-node';

// In the deps of registerInit:
deps: {
  events: eventsServiceRef,
},
```

The payload must have the same shape as the one passed to `publish`:

```ts
await events.publish({
  topic: 'signals',
  eventPayload: {
    recipients: { type: 'user', entityRef: 'user:default/user1' },
    channel: 'my-plugin',
    message: {
      message: 'hello world',
    },
  },
});
```

Prefer `SignalsService` where possible, because its types check the payload at compile time.
