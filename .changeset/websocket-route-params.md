---
'@backstage/backend-defaults': minor
---

**BREAKING**: WebSocket routes now treat segments starting with `:` as named parameters. For example, `/rooms/:roomId` now matches any non-empty room ID. Invalid or repeated parameter names cause registration to fail. To keep a literal leading colon, register it as `%3A`, for example `/rooms/%3AroomId`.

The router treats equivalent percent encodings as the same path. Literal routes take precedence over parameterized routes. Remove duplicate registrations that differ only by encoding.
