---
'@backstage/backend-defaults': patch
---

User credentials now expose the OAuth client that the user's token was issued to as `principal.clientId`, and audit events include it as `actor.clientId`. This makes it possible to tell requests from, for example, an MCP client apart from the same user's own session.
