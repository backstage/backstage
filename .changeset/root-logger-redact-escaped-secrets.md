---
'@backstage/backend-defaults': patch
---

The root logger now also redacts secrets that contain characters that JSON escapes, such as the line breaks in a private key. Before, the JSON output printed them in clear text. A secret that starts with another secret is now also redacted whole, not only the part they share.
