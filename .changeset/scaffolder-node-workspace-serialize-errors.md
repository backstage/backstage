---
'@backstage/plugin-scaffolder-node': patch
---

Saving a task workspace now fails with an error when the workspace directory is missing or contains files that can't be read. Previously this could hang indefinitely.
