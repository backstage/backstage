---
'@backstage/plugin-catalog-backend': patch
---

Providers using delta mutations and parents emitting children during processing can now change or clear the location keys of entities they exclusively own without recreating them. Updating a registered location's target keeps the `Location` and its exclusively owned children available and preserves their `metadata.uid` when their references and parent stay the same. When a provider includes the same entity reference in both `added` and `removed` in a delta, the addition takes precedence.

For duplicate child entities or locations emitted in one parent processing run, the catalog now uses the **first non-empty location key and the last definition with that key**. If no emission has a key, the last definition wins. Only the selected definition is checked for ownership, so discarded duplicates no longer trigger separate `experimental.catalog.conflict` events.
