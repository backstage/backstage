---
'@backstage/plugin-notifications-backend': patch
---

Added optional `notifications.allowedLinkHosts` to restrict external absolute notification links to an exact, case-insensitive list of hosts. The default remains unchanged (any resolvable `http`/`https` link). When the list is set, links must be absolute `http(s)` URLs or a single-slash relative path; ambiguous forms (multi-slash, `/https://…`, whitespace, backslashes) are rejected, and external links outside the list are rejected at create time. Links that resolve to the same origin as `app.baseUrl`, and safe relative links, are always allowed. An empty list rejects external absolute links while still allowing same-origin and relative links.
