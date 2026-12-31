---
'@backstage/backend-defaults': patch
---

WebSocket routes now support named path parameters such as `/rooms/:roomId`. Literal routes take precedence, including when a client uses percent encoding. To match a literal leading colon, register it as `%3A`.
