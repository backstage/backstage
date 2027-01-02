---
'@backstage/plugin-catalog-backend': patch
---

Providers and processors can now change or clear a location key without changing the candidate's `metadata.uid`. In a delta, adding a reference takes precedence over removing it.

Emit each reference only once per mutation or processing run. For duplicates, the catalog uses the last definition matching the first non-empty location key, or the last definition if all keys are empty.
