# @backstage/cli-module-package-manager-yarn

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.1.6

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- 2277b95: Updated `@yarnpkg/core` to `^4.9.3`, which fixes the broken `got` dependency published in `@yarnpkg/core@4.9.2`. The `pm verify-patches` command now works out of the box again, without adding any Yarn packages or resolutions to your project. If you added `@yarnpkg/cli`, `@yarnpkg/core`, `@yarnpkg/plugin-patch` or the `@yarnpkg/core/got` resolution to your root `package.json` for this command, you can remove them.
- a978fd2: `pm verify-patches --fix` now removes outdated `@backstage/*` patches whose changes are already included in the target release version. If an updated patch no longer applies, each patch is checked with `git apply --check -R` against the released package. A patch that reverse-applies in full is deleted along with its `resolutions` entry. Patches that only partly match are left for manual repair.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/release-manifests@0.0.17

## 0.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.1.6-next.0

### Patch Changes

- 2277b95: Updated `@yarnpkg/core` to `^4.9.3`, which fixes the broken `got` dependency published in `@yarnpkg/core@4.9.2`. The `pm verify-patches` command now works out of the box again, without adding any Yarn packages or resolutions to your project. If you added `@yarnpkg/cli`, `@yarnpkg/core`, `@yarnpkg/plugin-patch` or the `@yarnpkg/core/got` resolution to your root `package.json` for this command, you can remove them.
- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.5

### Patch Changes

- 1cffd6f: Made `@yarnpkg/cli`, `@yarnpkg/core`, and `@yarnpkg/plugin-patch` optional peer dependencies. `@yarnpkg/core@4.9.2` was published with a dependency on a patch file that only exists in the Yarn repository, which made installation fail for all projects depending on this module. To use the `pm verify-patches` command until this is fixed upstream, add these packages as `devDependencies` in your root `package.json`, together with the resolution `"@yarnpkg/core/got": "npm:^11.8.6"`. They will become regular dependencies again once a fixed version of `@yarnpkg/core` is published.
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/release-manifests@0.0.16
  - @backstage/cli-common@0.3.3

## 0.1.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/cli-common@0.3.3-next.0

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.1
  - @backstage/release-manifests@0.0.16-next.0

## 0.1.5-next.0

### Patch Changes

- 1cffd6f: Made `@yarnpkg/cli`, `@yarnpkg/core`, and `@yarnpkg/plugin-patch` optional peer dependencies. `@yarnpkg/core@4.9.2` was published with a dependency on a patch file that only exists in the Yarn repository, which made installation fail for all projects depending on this module. To use the `pm verify-patches` command until this is fixed upstream, add these packages as `devDependencies` in your root `package.json`, together with the resolution `"@yarnpkg/core/got": "npm:^11.8.6"`. They will become regular dependencies again once a fixed version of `@yarnpkg/core` is published.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.4

### Patch Changes

- Bumped version to account for a patch release.

## 0.1.3

### Patch Changes

- 84cfb88: Added a conservative `--fix` mode to `backstage-cli pm verify-patches` that can
  update project-owned Backstage package patches when an automated release
  upgrade leaves them pinned to older versions. The repair requires Yarn 3 or
  later.
- 673a35d: Fixed `backstage-cli pm verify-patches` failing to load unless projects installed the Yarn CLI package separately.
- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/release-manifests@0.0.15
  - @backstage/cli-common@0.3.2

## 0.1.3-next.2

### Patch Changes

- 84cfb88: Added a conservative `--fix` mode to `backstage-cli pm verify-patches` that can
  update project-owned Backstage package patches when an automated release
  upgrade leaves them pinned to older versions. The repair requires Yarn 3 or
  later.
- Updated dependencies
  - @backstage/cli-node@0.3.5-next.1

## 0.1.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/release-manifests@0.0.15-next.0

## 0.1.3-next.0

### Patch Changes

- 673a35d: Fixed `backstage-cli pm verify-patches` failing to load unless projects installed the Yarn CLI package separately.
- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.1.1

### Patch Changes

- de957f6: Added `@backstage/cli-module-package-manager-yarn` with `backstage-cli pm
verify-patches` to validate Yarn patch references, local patch files,
  lockfile consistency, and patched Backstage package versions against the
  selected Backstage release. The command is included in
  `@backstage/cli-defaults`.
- ce2a9c2: The `pm verify-patches` command now reports root-level Yarn resolutions that no longer match any dependency request in the lockfile.
- 064c2de: Updated the Yarn tooling dependencies to versions that avoid known security vulnerabilities.
- Updated dependencies
  - @backstage/cli-common@0.3.1

## 0.1.1-next.1

### Patch Changes

- 064c2de: Updated the Yarn tooling dependencies to versions that avoid known security vulnerabilities.

## 0.1.1-next.0

### Patch Changes

- de957f6: Added `@backstage/cli-module-package-manager-yarn` with `backstage-cli pm
verify-patches` to validate Yarn patch references, local patch files,
  lockfile consistency, and patched Backstage package versions against the
  selected Backstage release. The command is included in
  `@backstage/cli-defaults`.
