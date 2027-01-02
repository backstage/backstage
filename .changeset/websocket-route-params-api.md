---
'@backstage/backend-plugin-api': minor
---

WebSocket handlers now receive decoded path parameters. TypeScript infers the keys from the route, so a handler registered at `/rooms/:roomId` can read `params.roomId`.

**BREAKING PRODUCERS**: Custom implementations and mocks of `HttpRouterService` and `RootHttpRouterService` must pass `params` when invoking WebSocket handlers. Supply the decoded values for named parameters or `{}` for literal routes.
