---
'@backstage/techdocs-cli': patch
---

`techdocs-cli serve` and `serve:mkdocs` no longer exit with an error when the docs engine is stopped by a signal, such as Ctrl+C or a CI teardown.
