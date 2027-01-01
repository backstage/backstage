---
'@backstage/plugin-catalog': patch
---

Fixed entity pages that repeated the same catalog requests several times while loading. Asynchronous `EntitySwitch` conditions, such as the check for processing errors, now run once per page load.
