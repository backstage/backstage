---
'@backstage/cli-module-build': patch
---

Development backends using embedded PostgreSQL or SQLite exit immediately on Ctrl-C. Backends configured with an external database wait for shutdown hooks. Source changes and Enter request graceful restarts. Embedded PostgreSQL remains available across restarts and shuts down in the background after the development CLI exits or crashes. Its temporary directory is removed once PostgreSQL has stopped. Each development process cleans up only its own temporary database. On macOS and Linux, the CLI also cleans up the backend process group after the backend exits.
