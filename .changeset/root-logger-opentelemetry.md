---
'@backstage/backend-defaults': patch
---

The default root logger can send its log entries to OpenTelemetry again, which stopped when it no longer used Winston. Set the environment variable `OTEL_LOGS_EXPORTER`, for example to `otlp`, to turn it on. This requires version 3 of the OpenTelemetry SDK. If you use `DefaultRootAuditorService` for a separate audit log, its events are then sent too, under the logger name `backstage-service-root-auditor`. Remove `@opentelemetry/winston-transport` if you used it before. See [Setup OpenTelemetry](https://backstage.io/docs/tutorials/setup-opentelemetry#logs).
