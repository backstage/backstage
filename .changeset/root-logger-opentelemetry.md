---
'@backstage/backend-defaults': patch
---

The default root logger can send its log entries to OpenTelemetry again, which stopped when it no longer used Winston. Set the environment variable `OTEL_LOGS_EXPORTER`, for example to `otlp`, to turn it on. Audit events from the default auditor are then sent too, under the logger name `backstage-service-root-auditor`. `@opentelemetry/winston-transport` is no longer needed. See [Setup OpenTelemetry](https://backstage.io/docs/tutorials/setup-opentelemetry#logs).
