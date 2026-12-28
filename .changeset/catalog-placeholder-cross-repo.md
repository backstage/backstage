---
'@backstage/plugin-catalog-node': minor
'@backstage/plugin-catalog-backend': minor
---

Added support for configuring cross-repository catalog placeholder reads via `catalog.placeholders` (`crossRepositoryAccess` and `allow`) and programmatically via `catalogProcessingExtensionPoint.addPlaceholderAccessPolicy` and `PlaceholderProcessorOptions`, while preserving same-repository enforcement by default.
