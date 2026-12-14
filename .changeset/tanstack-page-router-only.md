---
'@backstage/frontend-adapter-tanstack-router': minor
---

**BREAKING** Removed `TanStackPageRouter`, `TanStackPageContent`, and the `children` prop on routers created with `createTanStackPageRouter`. Use `createTanStackPageRouter` and define the page content in your route components. Use React context to share extension inputs with those components.
