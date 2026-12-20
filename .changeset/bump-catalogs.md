---
'@backstage/cli-module-migrate': patch
---

Added pnpm catalog support to `versions:bump` and `versions:migrate`. By default, `versions:bump` updates explicit version ranges and the default catalog. Use `--catalog <name>` to update a named catalog separately.

Added `--dry-run` to preview version bumps and `--dry-run --json` to output the resolved versions as JSON.
