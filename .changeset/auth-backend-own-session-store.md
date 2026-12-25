---
'@backstage/plugin-auth-backend': patch
---

Replaced the `connect-session-knex` dependency with a session store of its own, which uses the same `sessions` table, so existing sessions keep working. `connect-session-knex` is no longer maintained and imports `express-session` without declaring it, which fails when dependencies are not hoisted, for example under the global virtual store of pnpm. The periodic removal of expired sessions now also stops when the backend shuts down.
