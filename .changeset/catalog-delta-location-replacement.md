---
'@backstage/plugin-catalog-backend': patch
---

Updating a registered location's target now keeps the `Location` and its children available and preserves each entity's `metadata.uid` when its reference and parent stay the same. Providers using delta mutations and parents emitting children during processing can change the location keys of entities they own without recreating them. When a provider includes the same entity reference in both `added` and `removed` in a delta, the addition takes precedence.

For duplicate child entities or locations emitted in one parent processing run, the catalog now uses the **first non-empty location key and the last definition with that key**. If no emission has a key, the last definition wins. Only the selected definition is checked for ownership, so discarded duplicates no longer trigger separate `experimental.catalog.conflict` events.
