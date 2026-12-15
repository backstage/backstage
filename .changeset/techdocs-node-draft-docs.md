---
'@backstage/plugin-techdocs-node': patch
---

TechDocs now keeps the `draft_docs` setting in `mkdocs.yml` instead of removing it during generation. Sites that already set `draft_docs` will stop publishing their draft pages, which matches how MkDocs and Zensical handle drafts. Drafts still show up when previewing locally with `techdocs-cli serve`.
