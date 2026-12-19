---
'@backstage/plugin-catalog-backend': patch
---

Entities can now move to a new location in place. When the entity provider or entity that already emits an entity starts emitting it with a new location key, for example after a registered location was updated to point at a new URL, the entity is updated rather than deleted and created again, or reported as a conflict. It keeps its ID, and its children are kept and updated as well, instead of being deleted along with it. Other providers and entities still can't take over an entity.
