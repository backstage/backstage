---
'@backstage/cli-node': patch
---

Fixed `--since` missing packages in pnpm workspaces when a lockfile update only changes which versions their dependencies resolve to.
