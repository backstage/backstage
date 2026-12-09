---
'@backstage/backend-defaults': patch
---

Added a `backend.auth.pluginTokenAlgorithm` configuration option for the algorithm used when minting plugin-to-plugin tokens. Defaults to ES256. Set it to ML-DSA-65 if your runtime supports that algorithm (Node 24+). Static `pluginKeyStore` keys continue to use each key's own `algorithm` setting.
