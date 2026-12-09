---
'@backstage/cli-module-build': patch
---

Embedded PostgreSQL is supported for temporary local development. The CLI generates a password when none is configured, preserves backend settings supplied through environment variables, and reports invalid connection options before starting PostgreSQL.
