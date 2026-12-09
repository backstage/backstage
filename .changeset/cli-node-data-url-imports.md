---
'@backstage/cli-node': patch
---

Fixed a crash with `ERR_INVALID_URL_SCHEME` in the backend development server and other commands that load the Backstage Node.js module hooks, when a `data:` URL is imported, for example through `--import=data:text/javascript,...` in `NODE_OPTIONS`. pnpm sets such an option for the scripts it runs when its global virtual store is enabled.
