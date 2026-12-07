---
'@backstage/integration': patch
---

Fixed relative paths being resolved outside of the repository for Bitbucket Server URLs that point at the repository root without a `/browse/` path, such as `https://bitbucket.example.com/projects/PROJ/repos/repo`, or with a bare `/browse` path, such as `https://bitbucket.example.com/projects/PROJ/repos/repo/browse`. These are now resolved against the repository content, which fixes reading files relative to entity source locations in that format.
