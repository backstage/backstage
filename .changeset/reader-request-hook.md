---
'@backstage/backend-plugin-api': minor
'@backstage/backend-defaults': patch
---

URL readers may advertise support for a per-operation `beforeRequest` hook. The GitHub URL reader invokes it before fetching resources, including deferred blob contents.
