---
'@backstage/plugin-scaffolder-react': patch
---

Fixed the experimental BUI form theme hiding the title and description of nested object parameters. Array items still use their card header instead of repeating the title. Nested objects without a `title` now show their property name as the heading, the same as the MUI theme.
