---
'@backstage/plugin-scaffolder': patch
---

Updated `RepoUrlPicker` to sync its internal state when `formData` changes externally (such as via `ui:backstage.default` derived defaults) and avoid emitting redundant `onChange` updates.
