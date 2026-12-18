---
'@backstage/backend-defaults': patch
---

Added log and audit sink extension points. Backend modules can now add destinations for log entries (`logSinksServiceRef`, e.g. an OpenTelemetry exporter) and audit events (`auditSinksServiceRef`) without replacing the built-in output. Log sinks receive the same filtered and redacted entries written to standard output; audit sinks receive every `AuditorEvent` with per-sink failure isolation.
