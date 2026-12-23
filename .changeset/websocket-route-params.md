---
'@backstage/backend-defaults': patch
'@backstage/backend-plugin-api': minor
---

WebSocket routes now support named path parameters. For example, a handler registered at `/rooms/:roomId` receives the decoded room ID in `params.roomId`. Literal paths take precedence.
