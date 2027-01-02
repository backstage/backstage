---
'@backstage/plugin-catalog-backend': patch
---

Fixed catalog text searches that treated underscores and percent signs as wildcards. Searching for `payments_api` now excludes `payments-api` from results, counts, and exports.
