---
'@backstage/plugin-scaffolder-backend-module-bitbucket-server': patch
---

Preserve the context path configured in `apiBaseUrl` when building the git remote URL in `publish:bitbucketServer:pull-request`.
