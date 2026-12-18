---
'@backstage/backend-defaults': patch
---

Added log and audit sink extension points. Backend modules can now add destinations for log entries (`logSinksServiceRef`) and audit events (`auditSinksServiceRef`) without replacing the built-in output. Log sinks receive the same filtered and redacted entries that are written to standard output; audit sinks receive every audit event, each with per-sink failure isolation.
