---
'@backstage/cli-module-report-api': patch
'@backstage/repo-tools': patch
---

Require a patched version of `lodash` and update API Extractor to eliminate a vulnerable transitive `lodash` installation in the repo tools.
