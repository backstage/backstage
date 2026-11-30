---
'@backstage/repo-tools': patch
---

Added a `--strict` flag to `repo schema openapi validate`. With it, warnings about generated OpenAPI code, such as a missing manifest or a generator or template version mismatch, cause the command to fail instead of only printing a warning.
