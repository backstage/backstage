---
'@backstage/techdocs-cli': patch
---

`techdocs-cli serve` and `serve:mkdocs` no longer fail with a non-zero exit code when the docs engine process is stopped by a signal, such as Ctrl+C or a CI teardown. Stopping the server is not a failure.
