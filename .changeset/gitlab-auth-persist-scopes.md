---
'@backstage/plugin-auth-backend-module-gitlab-provider': patch
---

Fixed additional GitLab scopes being lost on a page reload or in a new tab, which made the login popup appear again. The scopes granted to a session are now persisted and requested again on every token refresh.
