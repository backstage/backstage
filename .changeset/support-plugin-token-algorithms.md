---
'@backstage/backend-defaults': patch
---

Added a `backend.auth.pluginTokenAlgorithm` configuration option for the algorithm used when minting plugin-to-plugin tokens with the database key store. Defaults to ES256. Set it to ML-DSA-65 if your runtime supports that algorithm (Node 24+); the backend probes key generation at startup and rejects algorithms the runtime cannot use. Invalid algorithm names are also rejected at startup. Static `pluginKeyStore` keys continue to use each key's own `algorithm` setting for both key loading and token minting; values outside the supported allowlist (previously accepted as free-form strings) now stop the backend at startup.
