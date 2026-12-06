---
'@backstage/plugin-techdocs-backend-module-zensical': patch
---

Zensical sites now support TechDocs source storage, and the files matched by `exclude_docs` and `draft_docs` in `mkdocs.yml` are left out of the stored sources, the same way they are left out of the generated site.
