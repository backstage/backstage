---
'@backstage/backend-defaults': patch
---

User token verification warnings no longer include token contents. They now report fixed reasons for expired tokens, invalid signatures or claims, missing verification keys, and key lookup timeouts.
