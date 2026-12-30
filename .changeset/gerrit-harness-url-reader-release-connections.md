---
'@backstage/backend-defaults': patch
---

Fixed a connection and memory leak in the Gerrit and Harness URL readers, where every failed request with a large error response body left its connection open indefinitely. The Harness URL reader now also reports a failed archive download as an error when reading a tree, and the Gerrit URL reader reports a failed file download as an error when reading search results, instead of treating the error response as content.
