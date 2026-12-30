---
'@backstage/plugin-catalog': patch
'@backstage/plugin-scaffolder-react': patch
---

Limited the `@remixicon/react` dependency to versions below 4.9.0, matching the other Backstage packages. Version 4.9.0 and later are published under the Remix Icon License 1.0 instead of Apache-2.0.
