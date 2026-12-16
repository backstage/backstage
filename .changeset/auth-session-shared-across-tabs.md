---
'@backstage/core-app-api': patch
---

Fix requests failing with a revoked access token after another tab refreshed the session with an auth provider that revokes the previous token on refresh, such as GitLab. A refreshed or newly created session is now shared with other tabs that are signed in with the same provider, in browsers that support the Broadcast Channel API.
