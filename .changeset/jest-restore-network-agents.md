---
'@backstage/cli-module-test-jest': patch
---

Fixed the `rejectFrontendNetworkRequests` option sometimes blocking network requests in backend tests that ran after a frontend test file where all tests were skipped.
