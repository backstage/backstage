---
'@backstage/plugin-auth-backend': patch
---

Expired OAuth authorization sessions, and the authorization codes that belong to them, are now removed from the database every hour. Previously they were kept forever.
