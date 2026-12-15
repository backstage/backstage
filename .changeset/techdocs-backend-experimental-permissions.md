---
'@backstage/plugin-techdocs-backend': minor
---

Added opt-in support for restricting documentation access with the new `techdocs.entity.read` permission, enabled by `techdocs.experimentalTechdocsPermissions`. When enabled, documentation requires both `catalog.entity.read` and `techdocs.entity.read`. See the [TechDocs permissions guide](https://backstage.io/docs/features/techdocs/how-to-guides#how-to-restrict-access-to-techdocs-using-permissions).
