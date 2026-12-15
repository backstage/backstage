---
'@backstage/plugin-catalog-react': patch
'@backstage/plugin-catalog': patch
---

Fixed configured entity content titles being ignored when English (`en`) is selected. Other languages continue to use translations and their usual fallbacks.
