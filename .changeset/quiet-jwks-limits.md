---
'@backstage/backend-defaults': patch
---

Tightened how backends fetch signing keys for plugin-to-plugin tokens. The check that a calling plugin publishes signing keys no longer follows redirects, requires a `200` response, and times out after 5 seconds, matching the rules used when fetching the keys themselves. The limit on how often unknown signing keys can trigger a key refresh now applies separately to each key set location, so that tokens from one issuer can't exhaust it for others.
