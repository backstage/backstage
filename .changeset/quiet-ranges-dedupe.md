---
'@backstage/cli-node': patch
---

`PackageGraph.listChangedPackages` with `analyzeLockfile` no longer marks packages as changed when a `yarn.lock` range is added or removed but resolves to a version that is present in both lockfiles, such as a new range that resolves to an already installed version.
