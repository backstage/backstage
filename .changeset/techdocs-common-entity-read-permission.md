---
'@backstage/plugin-techdocs-common': patch
---

Added a `techdocs.entity.read` permission, available from the `/alpha` entry point as `techdocsEntityReadPermission` and included in `techdocsPermissions`, which allows access to documentation to be restricted further than access to the catalog entity it belongs to.

Also added a well-known `backstage.io/techdocs-visibility` annotation that can be used to mark an entity's documentation as restricted.
