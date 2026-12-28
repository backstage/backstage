---
'@backstage/plugin-catalog-backend': patch
---

The catalog now normalizes duplicate child entities and locations emitted during one parent processing run using **stored key first, then first key, last definition wins**. For each entity reference, the catalog prefers the stored non-empty location key if emitted, otherwise the first non-empty key emitted. It uses the last complete definition with that key, or the last definition overall if none has a key.

This avoids duplicate parent-child references. Conflicting duplicates discarded during normalization can produce a warning instead of a separate `experimental.catalog.conflict` event. The usual ownership checks still apply to the selected definition. Processors should emit each child reference only once per run.
