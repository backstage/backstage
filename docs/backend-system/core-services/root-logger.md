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

`WinstonLogger` remains available as a deprecated alias for
`DefaultRootLoggerService`. The deprecated `WinstonLoggerOptions` type retains
Winston transport members for existing code that inspects or wraps transports.
Use `DefaultRootLoggerServiceOptions` for new implementations; its transport
contract only requires a writable stream in object mode.

`WinstonLoggerLevelOverride` and `WinstonLoggerLevelOverrideMatchers` remain
deprecated aliases for `LoggerLevelOverride` and `LoggerLevelOverrideMatchers`.

### Message interpolation

The default root logger does not perform printf-style interpolation, such as
`%s` or `%d`, even when a custom format includes `format.splat()`.

The second argument accepts structured metadata or an `Error` object. If its
`message` property is truthy, that message is appended to the original log
message.

Interpolate values into the message before logging and pass structured metadata
separately:

```ts
const count = 42;

// The placeholder remains unchanged
logger.info('Processed %s entities', { count });

// Interpolate the value before logging
logger.info(`Processed ${count} entities`, { count });
```

### Uncaught exceptions and unhandled rejections

The backend registers process handlers for uncaught exceptions and unhandled
rejections outside the test environment and logs these errors through the root
logger.

The `handleExceptions` and `handleRejections` flags on custom Winston transports
no longer install process handlers.

Attach transports to the root logger to receive these logs. Configure any
additional crash reporting, flushing, or process exit behavior explicitly.
