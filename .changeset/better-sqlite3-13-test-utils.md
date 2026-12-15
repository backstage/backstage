---
'@backstage/backend-test-utils': patch
---

Updated dependency `better-sqlite3` to `^13.2.0`. That line ships prebuilt binaries for each platform, so test databases that use SQLite install without downloading or building anything.
