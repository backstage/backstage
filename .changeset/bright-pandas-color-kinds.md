---
'@backstage/plugin-catalog-graph': minor
---

Standard entity kinds now get distinct default node colors in the catalog graph (e.g. APIs in info, Resources in success, Systems in warning), while the focused entity keeps its secondary highlight and unknown kinds keep the previous primary color. The node hook now reports unfocused nodes with color `default` so the renderer can apply the kind-based palette.
