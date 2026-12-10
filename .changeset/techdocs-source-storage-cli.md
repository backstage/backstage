---
'@techdocs/cli': minor
---

Added `--include-sources`, `--source-excludes`, `--source-additional-files`, and `--no-source-engine-excludes` flags to `techdocs-cli generate`. When `--include-sources` is set, the original Markdown source files are preserved in a `_sources/` directory alongside the generated HTML output, leaving out the files that the documentation engine leaves out of the generated site. Use `--source-excludes` to leave out files with glob patterns, `--source-additional-files` to include other files instead of the default `README.md`, and `--no-source-engine-excludes` to store the files that the engine leaves out as well.
