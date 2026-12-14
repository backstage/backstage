---
'@backstage/backend-test-utils': patch
---

MySQL test databases now allow the client to retrieve the server's public key, which is needed to authenticate against MySQL 8 without TLS since `mysql2` 3.26. The minimum supported `mysql2` version is now 3.26.0, the first version that supports this option.
