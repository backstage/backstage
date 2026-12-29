---
'@backstage/plugin-catalog-import': patch
---

The import completion page now links to the registered `Location` even when its entity reference differs from the dry-run preview. Custom import integrations can supply `previewEntityRef` in `AnalyzeResult` and `PrepareResult` to identify the preview location.
