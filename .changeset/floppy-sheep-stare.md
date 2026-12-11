---
'@backstage/plugin-notifications-backend': patch
---

Added optional `notifications.allowedLinkHosts` to restrict external absolute notification links to an exact, case-insensitive list of hosts. The default remains unchanged (any `http`/`https` host). Absolute links must be `http(s)` URLs and relative links a single-slash path; ambiguous forms (multi-slash, `/https://…`, whitespace, backslashes) are always rejected. Links that resolve to the same origin as `app.baseUrl`, and safe relative links, are always allowed. When the list is set, external links outside it are rejected at create time. An empty list rejects external absolute links while still allowing same-origin and relative links.
