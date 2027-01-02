---
id: backend
title: Events Backend
sidebar_label: Events Backend
description: Receiving events over HTTP and distributing them across backend instances with the events backend plugin
---

The `@backstage/plugin-events-backend` package provides the `eventsPlugin`, which builds on the events service, `eventsServiceRef`, from `@backstage/plugin-events-node`. The plugin can receive events through HTTP endpoints and publishes them to the events service. It also provides an event bus that distributes events across multiple backend instances.

HTTP ingress endpoints can be enabled through configuration, or through the extension point of the plugin. The extension point also lets you add request validators, such as signature verification, and custom request body parsers.

## Installation

Add the plugin package to your backend:

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-events-backend
```

Then add the plugin to your backend:

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-events-backend'));
```

## Configuration

To create HTTP endpoints that receive events for a topic, add the topic to your configuration:

```yaml title="app-config.yaml"
events:
  http:
    topics:
      - bitbucketCloud
      - github
      - whatever
```

Only the topics in the configuration get an endpoint. The example above creates these endpoints:

```text
POST /api/events/http/bitbucketCloud
POST /api/events/http/github
POST /api/events/http/whatever
```

You can use these endpoints for webhooks from SCM providers in combination with suitable event subscribers, but you are not limited to those use cases.

You can also set how long subscription requests wait for new events before they are closed, which keeps them from stalling:

```yaml title="app-config.yaml"
events:
  notifyTimeoutMs: 55000
```

| Option                   | Description                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `events.http.topics`     | The topics for which to register an HTTP POST endpoint at `/api/events/http/{topic}`.                  |
| `events.notifyTimeoutMs` | The time in milliseconds to wait before closing a subscription events request. Defaults to 55 seconds. |

## Event retention

The database-backed event bus uses PostgreSQL. Events are retained for at least 10 minutes. After that window, cleanup aims to keep the newest 10,000 events, and events older than one day are eligible for deletion regardless of count.

Cleanup runs every minute in batches, so bursts and backlogs can temporarily leave more than 10,000 events. Subscriptions that have fallen behind the retained events are also removed. Consumers should be ready to recreate their subscriptions if they have been inactive for too long.

## Extending the HTTP ingress

Backend modules can customize how events are received by using the `eventsExtensionPoint` from `@backstage/plugin-events-node/alpha`.

### Validating requests

Use `addHttpPostIngress` to register a topic together with a request validator:

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { eventsExtensionPoint } from '@backstage/plugin-events-node/alpha';

export const eventsModuleYourFeature = createBackendModule({
  pluginId: 'events',
  moduleId: 'your-feature',
  register(env) {
    env.registerInit({
      deps: {
        events: eventsExtensionPoint,
      },
      async init({ events }) {
        events.addHttpPostIngress({
          topic: 'your-topic',
          validator: yourValidator,
        });
      },
    });
  },
});
```

The validator receives the parsed query parameters in `request.query`. To return a plain-text response, set the `contentType` of the rejection. Responses default to `application/json`. For example, a webhook validation request can return its query token without publishing an event:

```ts
events.addHttpPostIngress({
  topic: 'your-topic',
  validator: async (request, context) => {
    const validationToken = request.query.validationToken;
    if (typeof validationToken === 'string') {
      context.reject({
        status: 200,
        payload: validationToken,
        contentType: 'text/plain',
      });
    }
  },
});
```

### Parsing request bodies

The request body must be parsed before it can be validated. The plugin ships with a default parser for `application/json`. Use `addHttpPostBodyParser` to provide your own parser for other content types:

```ts
events.addHttpPostBodyParser({
  contentType: 'application/x-www-form-urlencoded',
  parser: async (req, _topic) => {
    return {
      bodyParsed: req.body.toString('utf-8'),
      bodyBuffer: req.body,
      encoding: 'utf-8',
    };
  },
});
```

Register the parser in the `init` method of a backend module, in the same way as the validator example above.
