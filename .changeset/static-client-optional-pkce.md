---
'@backstage/plugin-auth-backend': minor
---

Added a `requirePkce` option to `auth.staticClients`. Static clients with a `clientSecret` can set it to `false` to make PKCE optional for integrations that can't send a code challenge. PKCE is still required by default, and a challenge that is sent must use `S256` and is still verified.
