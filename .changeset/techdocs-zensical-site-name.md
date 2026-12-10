---
'@backstage/plugin-techdocs-backend-module-zensical': patch
'@techdocs/cli': patch
---

Zensical builds now write `site_name` and `site_description` from `mkdocs.yml` to `techdocs_metadata.json`, as MkDocs builds do, so the TechDocs reader shows the site title instead of a loading placeholder.
