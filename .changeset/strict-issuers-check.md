---
'@backstage/backend-defaults': patch
---

Added a `backend.auth.strictIssuerValidation` configuration option. When enabled, backends reject user and plugin tokens unless their issuer exactly matches the external base URL of the issuing plugin, as returned by the discovery service. Enable `auth.experimentalUserIdentityProofIssuer` in the auth backend before enabling this option, since limited user tokens without an issuer are rejected.
