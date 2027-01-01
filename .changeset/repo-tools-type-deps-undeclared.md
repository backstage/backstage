---
'@backstage/cli-module-repo-checks': patch
---

The `type-deps` command now also reports packages that the published type declarations import or augment without declaring them in `dependencies` or `peerDependencies`. Before, it only checked that these packages could be resolved, which hoisting usually allows even when they aren't declared, while package managers that don't hoist dependencies, such as pnpm, can't resolve them. Declaring the matching `@types` package also counts. Packages may see new errors for dependencies that were previously missed.
