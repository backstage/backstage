---
'@backstage/cli-module-new': patch
---

The CLI module template now generates source that Node.js can load directly. Relative imports use explicit `.ts` extensions, and `package.json` is read with `createRequire` instead of a plain JSON import.
