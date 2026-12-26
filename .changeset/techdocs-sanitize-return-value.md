---
'@backstage/plugin-techdocs-node': patch
---

Keep the comments and key order in `mkdocs.yml` when sanitization leaves the parsed configuration unchanged and the source is plain printable ASCII that uses none of YAML's anchors, aliases, merge keys, tags or explicit keys. Everything else is still rewritten, as it was before.
