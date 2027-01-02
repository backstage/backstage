---
'@backstage/frontend-test-utils': patch
'@backstage/test-utils': patch
---

The mock translation API now merges the default messages of translation refs that share an ID, matching the behavior of the real translation API. Previously only the messages of the ref that was used first were available in tests.
