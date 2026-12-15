---
'@backstage/cli-module-actions': patch
---

CLI action help now uses Node.js to strip ANSI formatting from descriptions, removing the dependency on `strip-ansi`.
