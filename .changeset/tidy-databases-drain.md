---
'@backstage/cli-module-build': patch
---

Development backends now exit immediately on Ctrl-C, including during startup or an ongoing shutdown. Source changes and Enter request graceful restarts. Embedded PostgreSQL remains available across restarts and cleans up independently after the development CLI exits or crashes. Each development process cleans up only its own temporary database. Backend child processes are terminated on interrupts, including during repo startup, and after the backend exits. Pressing Enter during a restart's shutdown phase forces the backend to stop. Enter is ignored for the first two seconds after each backend process starts.
