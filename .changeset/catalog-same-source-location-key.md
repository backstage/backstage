---
'@backstage/plugin-catalog-backend': patch
---

An entity can now move to a new location when the location that already emits it starts emitting it from somewhere else, for example after a registered location was updated to point at a new URL. Previously, the entity kept its old location and the new one was reported as a conflict. Other locations still can't take over the entity.
