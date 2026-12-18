---
id: root-logger
title: Root Logger Service
sidebar_label: Root Logger
description: Documentation for the Root Logger service
---

## Root Logger

The root logger is the logger that is used by other root services. It's where the implementation lies for creating child loggers around the backstage ecosystem including child loggers for plugins with the correct metadata and annotations.

If you want to override the implementation for logging across all of the backend, this is the service that you should override.

## Configuring the service

### Configuration parameters

The Root Logger Service can be configured with the `backend.logger` section of your `app-config.yaml`.

The following parameters are available:

- `level` (string, optional): Sets the global log level. Possible values are `debug`, `info`, `warn`, or `error`. Only messages at or above this level will be logged. This can also be set via the `LOG_LEVEL` environment variable, which takes precedence. Defaults to `info`. See [Modifying the log level](#modifying-the-log-level).

- `meta` (object, optional): Additional metadata to include with every log entry.

- `overrides` (array, optional): Allows to specify logger overrides for specific plugins or messages. Each override can match on plugin names, message patterns, or any field contained in the log, and set a custom log level for those matches.

- `redactAllowlist` (array of strings, optional): A list of values that should not be redacted from log output. By default, all sensitive configuration values are automatically redacted. Use this option to allow specific values through when they are known to be safe to log.

Log level overrides are useful for controlling the volume of logs generated in Backstage.
They allow you to apply a global log level, `info` for example, while setting a stricter level, such as `warn`, for specific verbose plugins.

The reverse is also possible: you can set a global log level of `warn` while enabling a more detailed level, such as `debug`, for certain logs.

Example:

```yaml
backend:
  logger:
    meta:
      env: prod # Every log message will have `env="prod"`

    level: info # Set the global log level to info (the default)

    overrides:
      # Set the log level to 'debug' for the catalog plugin logs
      - matchers:
          plugin: catalog
        level: debug

      # Ignore 'info' incoming HTTP requests logs from the rootHttpRouter service
      - matchers:
          service: rootHttpRouter
          type: incomingRequest
        level: warn

      # Ignore logs starting with "Registered scheduled task", unless they're warnings or errors
      - matchers:
          message: ['/^Registered scheduled task/']
        level: warn

    # Allow specific secret values to appear in logs without being redacted
    redactAllowlist:
      - 'backstage'
```

### Modifying the log level

The available log levels, in order of decreasing verbosity, are:

- `debug`: Detailed information, typically useful only when troubleshooting.
- `info`: General information about the application's operation. This is the default level.
- `warn`: Indicates potential issues or situations that may require attention.
- `error`: Indicates errors that have occurred but may not necessarily prevent the application from continuing.

The verbosity of the logging can be controlled by setting the log level. The log level determines the minimum severity level of events that will be output to the console. For example, if the log level is set to `info`, events with a severity level of `debug` will be ignored.

To increase the log level, you can set the `LOG_LEVEL` environment variable to a higher severity level, such as `warn` or `error`. However, be aware that increasing the log level might not result in more output if the existing code primarily emits logs at lower severity levels (e.g., `debug` or `info`). In such cases, you may need to adjust the logging statements within the code to use higher severity levels to see more output.

No additional steps are required beyond setting the `LOG_LEVEL` environment variable, but the effectiveness depends on the existing logging statements in the code.

To learn more, see the [Debugging Backstage](https://backstage.io/docs/tooling/local-dev/debugging) guide.

### Overriding the default implementation

The following example is how you can override the root logger service to add additional metadata to all log lines.

```ts
import {
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import { createBackend } from '@backstage/backend-defaults';
import { DefaultRootLoggerService } from '@backstage/backend-defaults/rootLogger';
import { createConfigSecretEnumerator } from '@backstage/backend-defaults/rootConfig';

const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.rootLogger,
    deps: {
      config: coreServices.rootConfig,
    },
    async factory({ config }) {
      const logger = DefaultRootLoggerService.create({
        meta: {
          service: 'backstage',
          // here's some additional information that is not part of the
          // original implementation
          podName: 'myk8spod',
        },
      });

      const secretEnumerator = await createConfigSecretEnumerator({
        logger,
      });
      logger.addRedactions(secretEnumerator(config));
      config.subscribe?.(() => logger.addRedactions(secretEnumerator(config)));

      return logger;
    },
  }),
);
```

The default JSON format, used when `NODE_ENV` is `production`, adds a `timestamp` field to every log line. If you pass your own `format`, include a timestamp in it to keep this field. Request logs no longer have a separate `date` field or a date at the start of the message, so use `timestamp` in log pipelines instead.

### Custom formats and transports

The default logger writes to standard output using colored text in development and
JSON with an ISO timestamp when `NODE_ENV` is `production`.
Custom instances created with `DefaultRootLoggerService` honor
`LOG_LEVEL` and include metadata inherited from their parent loggers.

You can supply Winston 3 transport instances and Winston or `logform` format
instances through the `transports` and `format` options. Install the dependencies
used by your custom implementation in your backend package. For example, inside
a root logger factory:

```ts
import { DefaultRootLoggerService } from '@backstage/backend-defaults/rootLogger';
import { format, transports } from 'winston';

const logger = DefaultRootLoggerService.create({
  meta: { service: 'backstage' },
  format: format.combine(format.timestamp(), format.json()),
  transports: [new transports.Console()],
});
```

When overriding the root logger, register configuration secrets for redaction as
shown in the previous example. An empty `transports` array disables output.

### Log sinks

The default logger can send its entries to additional destinations, called
sinks, without replacing the standard output. Sinks are registered as backend
modules through the `logSinksServiceRef` service reference. Every registered
sink receives every entry that is written to standard output, after the log
level filter and the redaction of secrets. A sink that throws is reported
without breaking the other sinks or the output.

Entries are delivered as a `LogSinkEntry`: the log `level`, the redacted
`message`, the `attributes` of the entry serialized and redacted as a whole,
and the `timestamp` of the entry in epoch milliseconds when it carries one.
An entry describing an error carries the standard `exception.type`,
`exception.message` and `exception.stacktrace` attributes.

Sinks must not depend on the root logger service, which would be circular.
Custom `transports` replace the sinks, like they replace the standard output.

Entries describing audit events are marked with `isAuditEvent: true` in their
attributes, so a sink can route them separately if it needs to. This covers
the auditor service, which writes its events through the root logger. The
deprecated standalone `WinstonRootAuditorService` builds its own logger, so
its events do not reach sinks. Sinks, like the standard output, also only see
the entries that pass the log level filter. For a reliable and complete
stream of audit events, use the auditor's own `auditSinksServiceRef` extension
point.

For example, a module that sends the entries to the
[OpenTelemetry Logs API](https://opentelemetry.io/docs/concepts/signals/logs/)
through the logger provider registered by the app's own OpenTelemetry SDK:

```ts
import { logs } from '@opentelemetry/api';
import {
  createBackendModule,
  createServiceFactory,
} from '@backstage/backend-plugin-api';
import {
  logSinksServiceRef,
  type LogSink,
} from '@backstage/backend-defaults/rootLogger';

// The values of SeverityNumber in @opentelemetry/api
const severityNumbers: Record<string, number> = {
  error: 17,
  warn: 13,
  info: 9,
  http: 7,
  verbose: 6,
  debug: 5,
  silly: 1,
};

export const openTelemetryLogsModule = createBackendModule({
  pluginId: 'app',
  register(reg) {
    reg.registerService(
      createServiceFactory({
        service: logSinksServiceRef,
        deps: {},
        async factory(): Promise<LogSink> {
          return {
            write(entry) {
              const logger = logs.getLogger('backstage-service-root-logger');
              const severityNumber = severityNumbers[entry.level];
              if (!logger.enabled({ severityNumber })) {
                return;
              }
              logger.emit({
                severityNumber,
                severityText: entry.level,
                ...(entry.timestamp === undefined
                  ? {}
                  : { timestamp: new Date(entry.timestamp) }),
                body: entry.message,
                attributes: entry.attributes,
              });
            },
          };
        },
      }),
    );
  },
});
```

The backend sends its logs there once the module is installed:

```ts
const backend = createBackend();
backend.add(openTelemetryLogsModule);
```

`WinstonLogger` remains available as a deprecated alias for
`DefaultRootLoggerService`. The deprecated `WinstonLoggerOptions` type retains
Winston transport members for existing code that inspects or wraps transports.
Use `DefaultRootLoggerServiceOptions` for new implementations; its transport
contract only requires a writable stream in object mode.

`WinstonLoggerLevelOverride` and `WinstonLoggerLevelOverrideMatchers` remain
deprecated aliases for `LoggerLevelOverride` and `LoggerLevelOverrideMatchers`.
