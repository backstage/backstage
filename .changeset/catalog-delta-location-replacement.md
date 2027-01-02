---
'@backstage/plugin-catalog-backend': patch
---

Providers using delta mutations and parents emitting children can now change or clear their candidates' location keys in place. Updating a registered location's target preserves the `metadata.uid` values of the `Location` candidate and its child candidates when their references and parent stay the same. When a provider includes the same entity reference in both `added` and `removed` in a delta, the addition takes precedence.

Emit each entity reference only once per provider mutation or parent processing run. For duplicates in a full mutation, delta additions, or child entities and locations, the catalog now uses the **first non-empty location key and the last definition with that key**. If no emission has a key, the last definition wins. After the first non-empty key, the catalog logs a warning for each later definition with a different or missing key. These duplicates don't create separate candidates.
