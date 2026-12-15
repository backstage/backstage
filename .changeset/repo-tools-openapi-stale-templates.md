---
'@backstage/repo-tools': minor
---

**BREAKING**: `repo schema openapi validate` now fails, instead of warning, when generated OpenAPI code was produced from older templates than the ones in the installed `@backstage/repo-tools`. After upgrading, you may need to run `generate` again for each package with generated OpenAPI code to fix the failure.
