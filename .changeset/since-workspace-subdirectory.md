---
'@backstage/cli-node': minor
---

**BREAKING**: `GitUtils.listChangedFiles` now only lists files inside the workspace root, with paths relative to it, and `GitUtils.readFileAtRef` reads paths relative to the workspace root. Tracked changes and the files at a ref previously used paths relative to the root of the git repository, which made the `--since` option of `repo build`, `repo test`, and `repo lint` miss committed and uncommitted changes to tracked files when the workspace root is in a subdirectory of the repository. Paths with other characters than ASCII are also no longer quoted and escaped. Otherwise nothing changes when the workspace root is the root of the repository.
