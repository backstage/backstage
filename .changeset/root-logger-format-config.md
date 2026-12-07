---
'@backstage/backend-defaults': patch
---

Added the `backend.logger.format` configuration option to choose the log output format. Set it to `json` to always write JSON logs, or `console` to always write colored, human-readable logs, regardless of `NODE_ENV`. When not set, logs are written as JSON when `NODE_ENV` is `production` and in the colored format otherwise, as before.
