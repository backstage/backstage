---
'@backstage/plugin-auth-backend': patch
---

The auth backend now asks the discovery service for its external base URL each time it issues a token or serves its OpenID Connect metadata, instead of once at startup. Tokens and metadata therefore follow a discovery service whose URLs change over time. Setups with a fixed URL are unaffected.
