---
'@backstage/plugin-techdocs-node': patch
---

The AWS S3, Google Cloud Storage, Azure Blob Storage and OpenStack Swift publishers now reject generated documentation containing symbolic links that resolve outside the output directory, matching the existing check in the local publisher.
