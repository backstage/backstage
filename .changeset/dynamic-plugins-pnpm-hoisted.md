---
'@backstage/backend-dynamic-feature-service': patch
---

Dynamic backend plugins now also resolve the modules they share with the host backend from the hidden `node_modules/.pnpm/node_modules` directory of pnpm, after the other places. Under the global virtual store of pnpm, a backend started with plain `node` could not load dynamic plugins that use packages the backend only depends on indirectly, such as `@backstage/backend-plugin-api`.
