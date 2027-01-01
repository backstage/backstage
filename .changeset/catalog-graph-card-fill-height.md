---
'@backstage/plugin-catalog-graph': patch
---

The `height` option of `CatalogGraphCard` and the `entity-card:catalog-graph/relations` extension is now a minimum height. The graph fills a card that is taller than this value, instead of leaving unused space below it, and a large graph still cannot stretch the card.
