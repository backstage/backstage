---
'@backstage/repo-tools': patch
---

`repo schema openapi validate` now fails when generated OpenAPI output was produced from out-of-date templates, instead of only warning. Regenerate the affected packages to fix it.
