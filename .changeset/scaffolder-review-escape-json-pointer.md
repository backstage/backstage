---
'@backstage/plugin-scaffolder-react': patch
---

The scaffolder review step now handles field names containing `/` or `~` correctly, so password and secret values in those fields are masked or hidden and their titles are shown.
