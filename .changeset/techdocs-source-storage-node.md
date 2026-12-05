---
'@backstage/plugin-techdocs-node': minor
---

Added `preserveTechDocsSources`, which copies the documentation sources of a generated TechDocs site into a `_sources/` folder alongside the generated HTML, together with a `manifest.json` index. It works with any documentation engine. By default it stores the docs directory and `README.md`, and always leaves out hidden files, symbolic links, and common build and dependency folders.

Generators can now implement the optional `getSourceLayout` method to report their docs directory and which files they leave out of the generated site. The MkDocs generator reports `docs_dir` and the files matched by `exclude_docs` and `draft_docs` in `mkdocs.yml`.
