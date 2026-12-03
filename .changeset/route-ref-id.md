---
'@backstage/frontend-plugin-api': minor
---

`createRouteRef` now accepts an optional `id`, which is recorded in the type of the route ref. This lets tools tell route refs of a plugin apart without running the plugin code. Use an ID that is unique among the routes of the plugin.
