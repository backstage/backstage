---
'@backstage/eslint-plugin': patch
---

Sped up finding which workspace package a linted file belongs to, which most rules do for every file and some for every import. This cuts lint time in large monorepos. Files in a package that is nested inside another package's directory are now attributed to the nested package rather than the outer one, and `no-relative-monorepo-imports` reports relative imports between the two packages in both directions.
