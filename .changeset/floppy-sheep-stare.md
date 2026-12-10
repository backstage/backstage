---
'@backstage/plugin-notifications-backend': patch
---

Added optional `notifications.allowedLinkHosts` to restrict absolute notification links to an exact, case-insensitive list of hosts. The default remains unchanged (any `http`/`https` host). When the list is set, absolute links outside it are rejected at create time. An empty list rejects all absolute links. Relative links continue to be allowed.
