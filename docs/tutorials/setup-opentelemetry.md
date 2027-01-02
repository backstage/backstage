---
id: setup-opentelemetry
title: Setup OpenTelemetry
description: Tutorial to setup OpenTelemetry metrics, traces and logs exporters in Backstage
---

Backstage uses [OpenTelemetry](https://opentelemetry.io/) to instrument its components by reporting traces, metrics and logs.

This tutorial shows how to setup exporters in your Backstage backend package. For demonstration purposes we will use a Prometheus exporter, but you can adjust your solution to use another one that suits your needs; see for example the article on [OTLP exporters](https://opentelemetry.io/docs/instrumentation/js/exporters/). This tutorial also includes exporting traces using the JSON/HTTP exporter with Jaeger being the ideal target, but this too can be adjusted to fit your needs by seeing the supported tooling in the [OTLP exporters](https://opentelemetry.io/docs/instrumentation/js/exporters/) documentation.

## Install dependencies

We will use the OpenTelemetry Node SDK and the `auto-instrumentations-node` packages.

Backstage packages, such as the catalog, use the OpenTelemetry API to send custom traces and metrics.
The `auto-instrumentations-node` will automatically create spans for code called in libraries like Express.
Adding `@opentelemetry/api` directly to your backend makes sure that the SDK and the Backstage packages share a single version of the API that the SDK supports.

```bash
yarn --cwd packages/backend add \
    @opentelemetry/api \
    @opentelemetry/sdk-node \
    @opentelemetry/auto-instrumentations-node \
    @opentelemetry/exporter-prometheus \
    @opentelemetry/exporter-trace-otlp-http
```

## Configure

In your `packages/backend/src` folder, create an `instrumentation.js` file.

```js title="in packages/backend/src/instrumentation.js"
// Prevent from running more than once (due to worker threads)
const { isMainThread } = require('node:worker_threads');

if (isMainThread) {
  const { NodeSDK } = require('@opentelemetry/sdk-node');
  const {
    getNodeAutoInstrumentations,
  } = require('@opentelemetry/auto-instrumentations-node');
  const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');
  const {
    OTLPTraceExporter,
  } = require('@opentelemetry/exporter-trace-otlp-http');

  // Exports the metrics on port 9464 at /metrics, on all network interfaces
  const prometheusExporter = new PrometheusExporter({ host: '0.0.0.0' });
  // We post the traces to localhost:4318/v1/traces
  const otlpTraceExporter = new OTLPTraceExporter({
    // Default Jaeger URL trace endpoint.
    url: 'http://localhost:4318/v1/traces',
  });
  const sdk = new NodeSDK({
    metricReaders: [prometheusExporter],
    traceExporter: otlpTraceExporter,
    instrumentations: [getNodeAutoInstrumentations()],
  });

  sdk.start();
}
```

The Prometheus exporter only listens on `localhost` by default. This prevents a Prometheus server running in another container or on another host from scraping it, which is why the example sets `host` to `0.0.0.0`. Leave out the `host` option if the metrics should only be reachable from the local machine.

You probably won't need all of the instrumentation inside `getNodeAutoInstrumentations()` so make sure to
check the [documentation](https://www.npmjs.com/package/@opentelemetry/auto-instrumentations-node) and tweak it properly.

### Logs

To also send the backend's log entries to OpenTelemetry, set the environment variable `OTEL_LOGS_EXPORTER`, for example to `otlp`.
With the configuration above, the Node SDK then sends them to the
[default OTLP endpoint](https://opentelemetry.io/docs/languages/sdk-configuration/otlp-exporter/),
`http://localhost:4318/v1/logs`. Jaeger only accepts traces, so if you use it, set `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` to an endpoint that supports logs, such as an OpenTelemetry Collector.

Backstage only sends logs when `OTEL_LOGS_EXPORTER` is set and isn't `none`. If you pass `logRecordProcessors` to the `NodeSDK`, set it as well. The SDK then uses your processors and ignores the variable.

This requires version 3 of the OpenTelemetry SDK, which is version 0.300.0 or later of `@opentelemetry/sdk-node`. With older versions, no logs are sent.
If you get traces and metrics but no logs, run `yarn dedupe @opentelemetry/api`, because the Backstage packages may still use a version before 1.10.
If you used `@opentelemetry/winston-transport` to export logs before, remove it. Otherwise some log entries, such as those from scaffolder tasks, are sent twice.

If you have replaced the root logger with your own `transports`, see the [root logger documentation](../backend-system/core-services/root-logger.md#opentelemetry).

### Views

The default histogram buckets for OpenTelemetry are in milliseconds, but the histograms that are created for Catalog processing emit metrics in second. You might want to adjust this to what fits your need. To do this you can use the [Views feature](https://opentelemetry.io/docs/concepts/signals/metrics/#views) like this:

This uses `AggregationType` from the `@opentelemetry/sdk-metrics` package, which you need to add to your backend:

```bash
yarn --cwd packages/backend add @opentelemetry/sdk-metrics
```

```js
const { AggregationType } = require('@opentelemetry/sdk-metrics');

const prometheus = new PrometheusExporter({ host: '0.0.0.0' });
const sdk = new NodeSDK({
  metricReaders: [prometheus],
  views: [
    {
      instrumentName: 'catalog.test',
      aggregation: {
        type: AggregationType.EXPLICIT_BUCKET_HISTOGRAM,
        options: {
          boundaries: [0.01, 0.1, 0.5, 1, 5, 10, 25, 50, 100, 500, 1000],
        },
      },
    },
  ],
});
```

The above will make all the histogram buckets use the same config. If you would like to take a more targeted approach you can do this:

```js
const prometheus = new PrometheusExporter({ host: '0.0.0.0' });
const sdk = new NodeSDK({
  metricReaders: [prometheus],
  views: [
    {
      instrumentName: 'catalog.test',
      aggregation: {
        type: AggregationType.EXPLICIT_BUCKET_HISTOGRAM,
        options: {
          boundaries: [
            0, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30, 60, 120, 300, 1000,
          ],
        },
      },
    },
  ],
});
```

## Local Development Setup

It's important to setup the NodeSDK and the automatic instrumentation **before**
importing any library. This is why we will use the nodejs
[`--require`](https://nodejs.org/api/cli.html#-r---require-module) flag when we
start up the application.

For local development, you can add the required flag in your `packages/backend/package.json`.

```json title="packages/backend/package.json"
"scripts": {
  "start": "backstage-cli package start --require ./src/instrumentation.js",
  ...
```

You can now start your Backstage instance as usual, using `yarn start` and you'll be able to see your metrics at: <http://localhost:9464/metrics>

### Troubleshooting

If you are having issues getting metrics or traces working there are some helpful diagnostic tools from OpenTelemetry you can use that can help.

Add the following snippet before the `sdk.start()` call:

```js
const { diag, DiagConsoleLogger, DiagLogLevel } = require('@opentelemetry/api');

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
```

This will then add OpenTelemetry debug logs that you can then look at to help get a better idea of why something may not be working as expected.

We don't recommend shipping this in production because of the log density.

## Production Setup

In your `.dockerignore`, add this line:

```text
!packages/backend/src/instrumentation.js
```

This ensures that Docker build will not ignore the instrumentation file if you are following the recommended `.dockerignore` setup.

In your `Dockerfile`, copy `instrumentation.js` file into the root of the working directory.

```dockerfile
COPY --chown=${NOT_ROOT_USER}:${NOT_ROOT_USER} packages/backend/src/instrumentation.js ./
```

And then add the `--require` flag that points to the file to the CMD array.

```dockerfile
// highlight-remove-next-line
CMD ["node", "packages/backend", "--config", "app-config.yaml"]
// highlight-add-next-line
CMD ["node", "--require", "./instrumentation.js", "packages/backend", "--config", "app-config.yaml"]
```

If you need to disable/configure some OpenTelemetry feature there are lots of [environment variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/) which you can tweak.

### Available Metrics

The following metrics are emitted by the core plugins included in a default Backstage installation. This is not an exhaustive list: plugins can emit additional metrics, and new metrics can be added in Backstage releases.

- `catalog_entities_count`: Total amount of entities in the catalog
- `catalog_registered_locations_count`: Total amount of registered locations in the catalog
- `catalog_relations_count`: Total amount of relations between entities
- `catalog.processed.entities.count`: Amount of entities processed
- `catalog.processing.duration`: Time spent executing the full processing flow
- `catalog.processors.duration`: Time spent executing catalog processors
- `catalog.processing.queue.delay`: The amount of delay between being scheduled for processing, and the start of actually being processed
- `catalog.stitched.entities.count`: Amount of entities stitched
- `catalog.stitching.duration`: Time spent executing the full stitching flow
- `catalog.stitching.queue.length`: Number of entities currently in the stitching queue
- `catalog.stitching.queue.delay`: The amount of delay between being scheduled for stitching, and the start of actually being stitched
- `scaffolder.task.count`: Count of task runs
- `scaffolder.task.duration`: Duration of a task run
- `scaffolder.step.count`: Count of step runs
- `scaffolder.step.duration`: Duration of a step runs
- `backend_tasks.task.runs.count`: Total number of times a task has been run. The `result` label is `started` when a run begins, and `completed`, `failed` or `aborted` when it ends. `aborted` means that the run was stopped by a cancellation or a shutdown
- `backend_tasks.task.runs.duration`: Histogram of task run durations
- `backend_tasks.task.runs.started`: Gauge recording the Unix epoch time (seconds) when each task (`taskId` label) was last started
- `backend_tasks.task.runs.completed`: Gauge recording the Unix epoch time (seconds) when each task (`taskId` label) was last completed

### Manually instrumented traces

Some Backstage packages emit manually instrumented spans in addition to the spans created by automatic instrumentation. Once trace exporting is configured, a default Backstage setup includes these manually instrumented spans alongside the automatic spans in your tracing backend:

- Catalog processing: `TaskPipelineLoop`, `ProcessingRun`, `ProcessingStage`, and `ProcessingStep`
- Scheduled backend tasks: `task <task ID>`
- MCP action execution: `tools/call <tool name>`

Plugins can emit their own spans, and spans can change as instrumentation evolves.

## References

- [Getting started with OpenTelemetry Node.js](https://opentelemetry.io/docs/instrumentation/js/getting-started/nodejs/)
- [OpenTelemetry NodeSDK API](https://open-telemetry.github.io/opentelemetry-js/classes/_opentelemetry_sdk_node.NodeSDK.html)
