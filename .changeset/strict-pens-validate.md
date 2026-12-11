---
'@backstage/repo-tools': patch
---

`repo schema openapi validate` now fails when generated OpenAPI output was produced from out-of-date templates, instead of only warning. Regenerate the affected packages to fix it. Also added a `--strict` flag, which makes the remaining warnings about generated code, such as a missing manifest or a generator version mismatch, fail the command as well.
