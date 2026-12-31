> For the complete documentation index, see [llms.txt](/llms.txt)

# Sending signals from the backend

> How to publish signals from backend plugins and receive them in the frontend

Signals let backend plugins push messages to the frontend in near real-time. The `@backstage/plugin-signals-node` package provides the `SignalsService` that backend plugins and modules use to publish these messages, and the `useSignal` hook from `@backstage/plugin-signals-react` lets frontend plugins receive them. The [Notifications](https://backstage.io/docs/notifications.md) plugin uses the same mechanism to announce new notifications.

## Signals or notifications?

Signals are delivered over a WebSocket connection between the signals backend and each signed-in user's browser. Only users who are connected when a signal is published receive it. Signals are not stored, so users who are offline or open Backstage later never see them.

Use signals for live updates to the UI, such as refreshing a view when a background task finishes. If users need to see the message later, or the message should appear in their notification list with read and unread state, use [notifications](https://backstage.io/docs/notifications/usage.md) instead. Notifications are stored, and use signals to reach connected users immediately when signals are installed.

## Installation

Make sure the signals backend and frontend plugins are installed in your app, as described in [Optional: Add Signals](https://backstage.io/docs/notifications.md#optional-add-signals).

To publish signals from your own backend plugin or module, add `@backstage/plugin-signals-node` as a dependency of that package:

```bash title="From your Backstage root directory"
yarn --cwd plugins/my-plugin-backend add @backstage/plugin-signals-node
```

To receive signals in your own frontend plugin, add `@backstage/plugin-signals-react` as a dependency of that package:

```bash title="From your Backstage root directory"
yarn --cwd plugins/my-plugin add @backstage/plugin-signals-react
```

## Defining a shared message type

Define the type of your signal messages in a common package, such as `plugins/my-plugin-common`, so that your backend and frontend plugins share the same type:

```ts title="plugins/my-plugin-common/src/index.ts"
export type MySignalType = {
  taskId: string;
  status: 'started' | 'finished';
};
```

Signal messages must be JSON objects, so define the message with a `type` alias rather than an `interface`.

## Publishing signals

Add `signalsServiceRef` as a dependency of your plugin or module to get access to the `SignalsService`, and call `publish` when something happens that the frontend should know about. In this example, the plugin notifies the user who started a task when it finishes:

```ts title="plugins/my-plugin-backend/src/plugin.ts"
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { signalsServiceRef } from '@backstage/plugin-signals-node';
import { MySignalType } from '@internal/plugin-my-plugin-common';
import Router from 'express-promise-router';

export const myPlugin = createBackendPlugin({
  pluginId: 'my-plugin',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        httpAuth: coreServices.httpAuth,
        userInfo: coreServices.userInfo,
        signals: signalsServiceRef,
      },
      async init({ httpRouter, httpAuth, userInfo, signals }) {
        const router = Router();

        router.post('/tasks/:taskId/run', async (req, res) => {
          const credentials = await httpAuth.credentials(req, {
            allow: ['user'],
          });
          const { userEntityRef } = await userInfo.getUserInfo(credentials);
          const { taskId } = req.params;

          res.status(202).end();

          // ... run the task ...

          await signals.publish<MySignalType>({
            recipients: { type: 'user', entityRef: userEntityRef },
            channel: 'my-plugin',
            message: { taskId, status: 'finished' },
          });
        });

        httpRouter.use(router);
      },
    });
  },
});
```

`publish` takes the following fields:

| Field        | Description                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `recipients` | Who receives the signal. Use `{ type: 'broadcast' }` for all subscribers, or `{ type: 'user', entityRef }` for one user, where `entityRef` can also be a list of refs. |
| `channel`    | The name of the channel that subscribers listen to. Use a name that is unique to your plugin.                                                                          |
| `message`    | A JSON object with the payload of the signal.                                                                                                                          |

To send a signal to every connected user, use a broadcast recipient:

```ts
await signals.publish<MySignalType>({
  recipients: { type: 'broadcast' },
  channel: 'my-plugin',
  message: { taskId: 'task-1', status: 'started' },
});
```

## Receiving signals in the frontend

In your frontend plugin, subscribe to the same channel with the `useSignal` hook, using the shared message type:

```tsx title="plugins/my-plugin/src/components/TaskStatus.tsx"
import { useEffect } from 'react';
import { useSignal } from '@backstage/plugin-signals-react';
import { MySignalType } from '@internal/plugin-my-plugin-common';

export const TaskStatus = () => {
  const { lastSignal, isSignalsAvailable } =
    useSignal<MySignalType>('my-plugin');

  useEffect(() => {
    if (lastSignal?.status === 'finished') {
      // Refresh the data for lastSignal.taskId
    }
  }, [lastSignal]);

  // ...
};
```

`lastSignal` holds the most recent message received on the channel, or `null` if no message has arrived yet. `isSignalsAvailable` is `false` when the signals plugin is not installed in the app, so you can fall back to polling in that case.

## Using the events service

Signals are published to the `signals` topic of the events system. Code that already uses the `EventsService` from `@backstage/plugin-events-node` can publish to that topic with the same payload shape as `publish`, but in most cases you should use `SignalsService`, which type-checks the payload.
