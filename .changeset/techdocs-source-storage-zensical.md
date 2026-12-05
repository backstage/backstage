---
'@backstage/plugin-techdocs-backend-module-zensical': patch
---

Zensical sites now support TechDocs source storage, including leaving out the files matched by `exclude_docs` and `draft_docs` in `mkdocs.yml` when `techdocs.generator.preserveSources.engineExcludes` is enabled.
