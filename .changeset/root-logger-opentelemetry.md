---
'@backstage/backend-defaults': patch
---

The default root logger now sends its log entries to OpenTelemetry if the backend has registered a logger provider. The same goes for the separate logger of `DefaultRootAuditorService`. This replaces the export through `@opentelemetry/winston-transport`, which stopped working in version 0.20.0, when the loggers no longer used Winston. It requires version 3 of the OpenTelemetry SDK. The root logger redacts secrets in the same way as in the standard output. The separate logger of `DefaultRootAuditorService` doesn't redact secrets in either output.

The OpenTelemetry Node SDK registers a logger provider by default, so logs are now exported even if you never installed `@opentelemetry/winston-transport`. Set the environment variable `OTEL_LOGS_EXPORTER=none` to turn off the export.

Nothing is sent if you create the logger with your own `transports`. If you only use them for a console transport, remove the option to get the logs in OpenTelemetry.
