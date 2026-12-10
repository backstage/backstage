---
'@backstage/plugin-techdocs': patch
'@backstage/plugin-techdocs-backend-module-zensical': patch
'@techdocs/cli': patch
---

TechDocs now shows the configured site name and description for Zensical builds, and falls back to the catalog entity title or name when a site has no `site_name`.
