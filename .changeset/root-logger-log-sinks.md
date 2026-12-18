---
'@backstage/backend-defaults': patch
---

Added a log sink extension point to the root logger. Backend modules can now add destinations for log entries, such as an OpenTelemetry exporter, through `logSinksServiceRef`. Sinks receive the same filtered and redacted entries that are written to standard output.
