---
'@backstage/plugin-catalog-react': patch
---

`EntityContentBlueprint` now exposes configured English titles through `defaultMessage` on the title translation tuple. Update `@backstage/plugin-catalog` alongside this package so entity tabs honor these overrides.
