---
'@backstage/plugin-devtools-backend': patch
---

The Info tab now reads `backstage.json` from the root of the Backstage installation and the lockfile from the root of the workspace, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
