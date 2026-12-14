---
'@backstage/catalog-model': patch
---

Entity schema validation no longer generates code at runtime, and this package no longer depends on `ajv`. Validators from this package now work under a Content Security Policy without `'unsafe-eval'`, and importing the package no longer does any upfront validation work. Validation error messages are worded differently than before, so don't rely on their exact text. Unknown keywords in custom schemas are now ignored rather than rejected.

Catalog model layers created with `createCatalogModelLayer` now run their builder on first use rather than when created, so errors in a layer definition are reported when the catalog model is compiled.
