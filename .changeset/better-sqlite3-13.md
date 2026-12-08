---
'@backstage/backend-defaults': patch
---

The optional `better-sqlite3` peer dependency now accepts version 13 as well. That line ships prebuilt binaries for each platform and no longer uses `prebuild-install`, so the SQLite database support installs without downloading or building anything.
