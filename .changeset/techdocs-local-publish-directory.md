---
'@backstage/plugin-techdocs-node': minor
---

The local TechDocs publisher now stores the generated docs in `node_modules/.cache/backstage/techdocs` in the root of the Backstage project by default, instead of in `static/docs` in the installed `@backstage/plugin-techdocs-backend` package. With the default `techdocs.builder: local`, docs are generated again when they are first opened. If something else puts docs in the old directory, set `techdocs.publisher.local.publishDirectory`.
