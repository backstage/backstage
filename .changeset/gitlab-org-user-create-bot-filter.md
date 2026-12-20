---
'@backstage/plugin-catalog-backend-module-gitlab': patch
---

Fixed `GitlabOrgDiscoveryEntityProvider` ingesting project and group access token bots from `gitlab.user_create` events on self-managed instances. The event now uses the same filtered user lookup as the full refresh.
