---
'@backstage/frontend-adapter-tanstack-router': minor
---

**BREAKING** Removed the standalone `TanStackPageRouter` component. Use `createTanStackPageRouter` with your plugin's route tree and render `TanStackPageContent` where the page's children belong.
