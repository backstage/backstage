---
id: scheduler
title: Scheduler Service
sidebar_label: Scheduler
description: Documentation for the Scheduler service
---

When writing plugins, you sometimes want to have things running on a schedule, or something similar to cron jobs that are distributed through instances that your backend plugin is running on. We supply a task scheduler for this purpose that is scoped per plugin so that you can create these tasks and orchestrate their execution.

## Using the service

The following example shows how to get the scheduler service in your `example` backend to issue a scheduled task that runs across your instances at a given interval.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        scheduler: coreServices.scheduler,
      },
      async init({ scheduler }) {
        await scheduler.scheduleTask({
          frequency: { minutes: 10 },
          timeout: { seconds: 30 },
          id: 'ping-google',
          fn: async () => {
            await fetch('http://google.com/ping');
          },
        });
      },
    });
  },
});
```

## Continuous execution

Use continuous execution for a consumer or worker that should keep processing on
one backend instance. The owner runs callbacks sequentially and waits one second
after each success. After a failure, the retry delay starts at one second and
doubles up to one minute. A success resets the delay. Lease renewal continues
during these waits.
Continuous tasks use the default `global` scope; `local` scope is not supported.

```ts
await scheduler.scheduleTask({
  id: 'consume-events',
  frequency: { trigger: 'continuous' },
  timeout: { seconds: 15 }, // Renewable lease duration
  fn: async signal => {
    await consumeNextBatch({ signal });
  },
});
```

Have the callback wait for work when the queue is empty. The scheduler records
each completed invocation in the database, so returning immediately when idle
causes about one database write per second per task in addition to heartbeats.

`timeout` is required and must be at least five seconds. For continuous tasks it
controls the renewable lease duration, rather than callback duration. Ownership
can continue indefinitely while renewals succeed. There is no invocation deadline:
callbacks may run until completion, cancellation, shutdown, or loss of ownership.
Each invocation waits for the previous callback to settle. Callbacks must observe
their abort signal and stop promptly.

Heartbeats run independently of callbacks. Their interval is 30% of the usable
lease duration (the configured duration minus 500 ms), bounded between one second
and one hour:
`min(1 hour, max(1 second, (timeout - 500 ms) * 0.3))`. With a 15-second lease,
heartbeats are nominally 4.35 seconds apart and the local safety deadline is
14.5 seconds after the start of the last successful claim or renewal request.
Scheduling from request starts prevents ordinary database latency from accumulating
between heartbeats. Only one renewal request runs at a time.

A transient renewal error is retried after one second while the last confirmed
lease remains valid. Definite ownership loss aborts the callback immediately when
detected. The local safety deadline also aborts it if renewal fails or stalls.
Backend shutdown or the task's `signal` stops renewal, aborts the callback and
pending waits, and releases ownership after the callback settles.

Database time determines expiration. On second-precision databases, expiration is
rounded upward by less than a second to preserve the local safety margin. A healthy
standby normally discovers expired ownership within five seconds. With the
15-second example lease, crash failover typically takes roughly 10–21 seconds;
longer leases increase failover time. Remote cancellation is detected on renewal
or callback completion; settings changes are detected on renewal. Long heartbeat
intervals can delay that detection by up to an hour. Database latency, event loop delays, and availability
can extend these timings; they are not strict latency guarantees.

Paused instances and callbacks that ignore cancellation may keep doing work after
another instance takes over. Continuous execution does not guarantee exactly-once
processing or strict global non-overlap; use idempotent operations or resource-level
fencing where needed.

To read continuous schedules from configuration, explicitly enable them:

```ts
const schedule = readSchedulerServiceTaskScheduleDefinitionFromConfig(
  config.getConfig('schedule'),
  { allowContinuous: true },
);
await scheduler.createScheduledTaskRunner(schedule).run({ id: 'consumer', fn });
```

The one-argument config reader and `SchedulerServiceTaskScheduleDefinition` retain
their duration, cron, and manual schedule contracts. Use
`SchedulerServiceContinuousTaskScheduleDefinition` and its `Config` counterpart to
annotate continuous definitions.

The cancellation REST endpoint invalidates current ownership. Continuous execution
can then resume on any instance; cancellation does not permanently disable a task.

## REST API

The scheduler exposes a REST API on top of each plugin's base URL, that lets you inspect and affect the current state of all of that plugin's tasks.

### `GET <pluginBaseURL>/.backstage/scheduler/v1/tasks`

Lists all tasks that the given plugin registered at startup, and their current states.

For example, to list all scheduled tasks for the Catalog plugin:

```sh
curl 'https://<instance-name>/api/catalog/.backstage/scheduler/v1/tasks'
```

You can try this out on the Backstage demo instance:

```sh
curl 'https://demo.backstage.io/api/catalog/.backstage/scheduler/v1/tasks'
```

The response shape is as follows:

```json
{
  "tasks": [
    {
      "taskId": "InternalOpenApiDocumentationProvider:refresh",
      "pluginId": "catalog",
      "scope": "global",
      "settings": {
        "version": 2,
        "cadence": "PT10S",
        "initialDelayDuration": "PT10S",
        "timeoutAfterDuration": "PT1M"
      },
      "taskState": {
        "status": "idle",
        "startsAt": "2025-04-11T20:35:13.418+02:00",
        "lastRunEndedAt": "2025-04-11T20:35:03.453+02:00"
      },
      "workerState": {
        "status": "initial-wait"
      }
    }
  ]
}
```

Each task has the following properties:

| Field                           | Format               | Description                                                                                                                                                                    |
| ------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `taskId`                        | string               | A unique (per plugin) ID for the task                                                                                                                                          |
| `pluginId`                      | string               | The plugin where the task is scheduled                                                                                                                                         |
| `scope`                         | string               | Either `local` (runs on each worker node with potential overlaps, similar to `setInterval`), or `global` (coordinates execution across worker nodes using a lease)             |
| `settings`                      | object               | Serialized form of the initial settings passed in when scheduling the task. The only completely fixed well known field is `version`; the others depend on what version is used |
| `settings.version`              | string               | Internal identifier of the format of the settings object. The format of this object can change completely for each version. This document describes version 2 specifically     |
| `settings.cadence`              | string; ISO duration | How often the task runs. Either `continuous`, `manual` (only runs when manually triggered), or an ISO duration string starting with the letter P, or a `cron` format string    |
| `settings.initialDelayDuration` | string; ISO duration | How long workers wait at service startup before starting to look for work, to give the service some time to stabilize, as an ISO duration string (if configured)               |
| `settings.timeoutAfterDuration` | string; ISO duration | Invocation timeout for scheduled tasks, or renewable lease duration for continuous tasks                                                                                       |
| `taskState`                     | object               | The current state of the task (see below for details)                                                                                                                          |
| `workerState`                   | object               | The status of the worker responsible for task                                                                                                                                  |

The `taskState` shape depends on whether the task is currently running or not. When running:

| Field                      | Format                        | Optional | Description                                                              |
| -------------------------- | ----------------------------- | -------- | ------------------------------------------------------------------------ |
| `taskState.status`         | string                        |          | `running`                                                                |
| `taskState.startedAt`      | string; ISO timestamp         |          | When the current task run started (ownership began for continuous tasks) |
| `taskState.timesOutAt`     | string; ISO timestamp         |          | When the task run times out, or ownership expires for continuous tasks   |
| `taskState.lastRunError`   | string; JSON serialized error | optional | When the task last ran, if it threw an error, this field contains it     |
| `taskState.lastRunEndedAt` | string; ISO timestamp         | optional | When the task last ran, it ended at this time                            |

When the task is idle:

| Field                      | Format                        | Optional | Description                                                                                |
| -------------------------- | ----------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| `taskState.status`         | string                        |          | `idle`                                                                                     |
| `taskState.startsAt`       | string; ISO timestamp         | optional | When the task is scheduled to run next; will not be set if the task uses manual scheduling |
| `taskState.lastRunError`   | string; JSON serialized error | optional | When the task last ran, if it threw an error, this field contains it                       |
| `taskState.lastRunEndedAt` | string; ISO timestamp         | optional | When the task last ran, it ended at this time                                              |

The `workerState` shape is as follows:

| Field                | Description                                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `workerState.status` | The status of the worker responsible for task; either `initial-wait` (right at service startup), `running` (task is currently running), or `idle` (task is not running at the moment) |

### `POST <pluginBaseURL>/.backstage/scheduler/v1/tasks/<taskId>/trigger`

Schedules the given task ID for immediate execution, instead of waiting for its
next scheduled time slot to arrive.

For example, to trigger a specific Catalog task:

```bash
curl -X POST "https://<instance-name>/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider:refresh/trigger"
```

A working example would be:

```bash
curl -X POST "https://demo.backstage.io/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider:refresh/trigger"
```

Note that there can still be an additional small delay before a worker discovers
that the task is due and actually picks it up. This typically takes less than a
second, but it can vary.

The request has no body.

Responds with

- `200 OK` if successful
- `404 Not Found` if there was no such registered task for this plugin
- `409 Conflict` if the task was already in a running state

### `POST <pluginBaseURL>/.backstage/scheduler/v1/tasks/<taskId>/cancel`

Cancels the running task with the given task ID.

Note that `<taskId>` must be URL-encoded so that it remains a single path segment
in the URL (for example by using `encodeURIComponent` in JavaScript or standard
percent-encoding).

For example, to cancel a specific Catalog task:

```bash
curl -X POST "https://<instance-name>/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider%3Arefresh/cancel"
```

A working example would be:

```bash
curl -X POST "https://demo.backstage.io/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider%3Arefresh/cancel"
```

Scheduled workers can take a few seconds to detect cancellation. For continuous
tasks, see [Continuous execution](#continuous-execution) for how the heartbeat
interval affects cancellation.

The scheduler aborts the signal passed to a task when the task is cancelled or the
backend shuts down. Scheduled invocations also abort when they exceed their timeout;
continuous invocations abort when ownership is lost. Tasks should stop their
work when that happens, for example by calling `signal.throwIfAborted()` between
steps. Errors that a task throws after the signal is aborted are reported based
on why it was aborted:

- After a cancellation or a shutdown, the run isn't treated as a failure, and
  the error is only logged at debug level. A cancelled run is recorded with a
  `Task was cancelled` error.
- After a timeout, the run is always treated as a failure, even if the task
  returns normally. A warning is logged, and the timeout is recorded as the
  run's error.

The request has no body.

Responds with

- `200 OK` if successful
- `404 Not Found` if there was no such registered task for this plugin
- `409 Conflict` if the task was not in a running state

## Testing

The `@backstage/backend-test-utils` package provides `mockServices.scheduler`, which provides a mocked implementation of the scheduler service that can be used in tests. By default, `startTestBackend` uses this mock and runs registered tasks on startup, except for manual tasks, continuous tasks, and tasks with an initial delay. Use `triggerTask` to run a continuous callback once.

A dedicated instance can be used for more control during testing:

```ts
it('should trigger a task', async () => {
  const scheduler = mockServices.scheduler();

  const { server } = await startTestBackend({
    features: [scheduler.factory()],
  });

  await scheduler.triggerTask('some-task-id');

  // Next verify that the plugin state is updated accordingly
  // e.g. by calling the API or verifying database state
});
```
