---
'@backstage/eslint-plugin': patch
---

Fixed the `no-undeclared-imports` rule crashing on Windows when fixes are applied, because it could not start `yarn` or `pnpm` there.
