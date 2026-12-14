---
'@backstage/cli-module-oxlint': patch
---

Package `no-restricted-imports` settings now merge with the preset's restrictions instead of replacing them, in both the `backstage` and `strict` presets. A later entry for the same import replaces the earlier entry, so a package or shared configuration can add restrictions — and adjust individual ones — without restating the role's built-in list. The factory also exports `mergeNoRestrictedImports` with the same semantics, so an override can extend a top-level setting without restating every restriction.
