---
'@backstage/plugin-catalog-react': patch
---

Updated `EntityPeekAheadPopover` to use `EntityDisplayName` so entity titles are resolved through the `EntityPresentationApi` (displaying `metadata.title`, `spec.profile.displayName`, or `namespace/name` for non-default namespaces).
