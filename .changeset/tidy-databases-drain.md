---
'@backstage/cli-module-build': patch
---

Development backends using embedded PostgreSQL or SQLite exit immediately on Ctrl-C. Backends configured with an external database wait for shutdown hooks. Source changes and Enter request graceful restarts. Embedded PostgreSQL remains available across restarts and cleans up independently after the development CLI exits or crashes. Each development process cleans up only its own temporary database. The CLI collects backend child processes after the backend exits.
