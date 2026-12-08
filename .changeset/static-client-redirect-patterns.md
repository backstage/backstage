---
'@backstage/plugin-auth-backend': minor
---

Added a `redirectUriPatterns` option to `auth.staticClients` for clients that use a different redirect URI for each connection. Patterns use the same glob-style matching as `clientIdMetadataDocuments.allowedRedirectUriPatterns`. A client must now have at least one entry in `redirectUris` or `redirectUriPatterns`, and `redirectUris` is no longer required when patterns are set.
