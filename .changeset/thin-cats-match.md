---
'@backstage/connections': minor
---

Added support for connection types to customize connection matching, including services whose web and API URLs use different hosts.

**BREAKING**: `ConnectionTypeDefinition` now requires a `match` method. Handwritten definitions must implement it to select a configured connection or return `undefined`. Built-in connection types already provide a matcher.
