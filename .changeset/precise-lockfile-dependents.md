---
'@backstage/cli-node': patch
---

`PackageGraph.listChangedPackages` with `analyzeLockfile` now only marks a package as changed when an external package version it depends on, directly or transitively, has changed. Previously a lockfile change to any version of a dependency marked every package that depended on any version of it.

`analyzeLockfile` also accepts `{ includeDevDependencies: false }`, which ignores lockfile changes that only reach a package through its `devDependencies`.

The alpha `PackageManagerLockfile` interface has a new `getResolvedPackages` method, implemented for both Yarn and pnpm lockfiles, that lists every package the given packages resolve to with their dependencies.
