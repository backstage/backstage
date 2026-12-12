---
'@backstage/plugin-catalog-backend': minor
---

Added experimental publishing of entity changes to the events system. Set `catalog.experimentalEntityChangeEvents.enabled` to `true` to publish an event on the `experimental.catalog.entity.changes` topic each time an entity is created, updated, or deleted. See the [catalog configuration docs](https://backstage.io/docs/features/software-catalog/configuration#publishing-entity-changes-to-the-events-system) for details.
