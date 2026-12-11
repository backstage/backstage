---
'@backstage/plugin-techdocs-node': patch
---

The local publisher now replaces a published site as a whole instead of copying the new build over it, so files left over from a previous build are removed and pages that were removed from the documentation are no longer served. A failed publish leaves the published site as it was. Symlinks within a generated site are published as copies of the files they point to.

New sites are assembled in a `.techdocs-staging` directory inside the publish directory. Top-level directories in the publish directory whose names start with a dot, including the staging directory, are no longer served. While a site is published, the publish directory briefly needs room for both the previous and the new copy of the site. Because each site directory is replaced, a site directory that is itself a symlink or a mount point is replaced by a regular directory, or fails to publish.
