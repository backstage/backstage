---
'@backstage/frontend-plugin-api': minor
---

`createRouteRef` now accepts an optional `id`, which is recorded in the type of the route ref. This lets tools tell route refs of a plugin apart without running the plugin code. Use the ID of the extension that the route ref is passed to, for example `page:my-plugin`.
