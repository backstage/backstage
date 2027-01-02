---
'@backstage/plugin-catalog-backend': patch
---

Providers using delta mutations and parents emitting children during processing can now change or clear the location keys of entities they exclusively own without recreating them. Updating a registered location's target keeps the `Location` and its exclusively owned children available and preserves their `metadata.uid` when their references and parent stay the same. When a provider includes the same entity reference in both `added` and `removed` in a delta, the addition takes precedence.

Emit each entity reference only once per provider mutation or parent processing run. For duplicates in a full mutation, delta additions, or child entities and locations, the catalog now uses the **first non-empty location key and the last definition with that key**. If no emission has a key, the last definition wins. The catalog warns about conflicting later emissions and checks ownership only for the selected definition, even if a discarded definition matches the stored key. Discarded children no longer trigger separate `experimental.catalog.conflict` events.
