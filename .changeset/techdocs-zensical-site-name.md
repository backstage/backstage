---
'@backstage/plugin-techdocs-backend-module-zensical': patch
'@techdocs/cli': patch
---

The Zensical generator now writes `site_name` and `site_description` from `mkdocs.yml` into `techdocs_metadata.json`, so the TechDocs reader shows the site title instead of a loading placeholder.
