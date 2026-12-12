---
'@backstage/plugin-catalog-backend': minor
'@backstage/plugin-catalog-node': minor
---

Added an experimental way for backend modules to receive the refs of entities as they're created, updated, or deleted. Modules add a consumer through the new `catalogEntityChangesExtensionPoint` from `@backstage/plugin-catalog-node/alpha`, and receive changes in batches, with at-least-once delivery. See the [catalog configuration docs](https://backstage.io/docs/features/software-catalog/configuration#reacting-to-entity-changes) for details.
