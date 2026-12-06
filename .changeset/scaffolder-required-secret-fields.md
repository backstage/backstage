---
'@backstage/plugin-scaffolder-backend': patch
---

Task creation and dry-run requests now accept required top-level `ui:field: Secret` parameters when the request supplies them in `secrets`. Requests with a missing required secret return a validation error.
