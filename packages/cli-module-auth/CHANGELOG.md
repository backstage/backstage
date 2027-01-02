# @backstage/cli-module-auth

## 0.1.8-next.2

### Patch Changes

- efb07e3: build(deps): Bump `glob` from 14.0.9 to 15.0.5

## 0.1.8-next.1

### Patch Changes

- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/types@1.3.0-next.0
  - @backstage/errors@1.4.2-next.0

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0

## 0.1.7

### Patch Changes

- c97efda: `backstage-cli auth` now keeps its tokens in the system credential store through `@napi-rs/keyring` instead of the archived `keytar` package. `@napi-rs/keyring` ships prebuilt binaries, so installs no longer build `keytar` or print its `fs.R_OK` deprecation warning on Node.js 24. Logins stored by earlier versions keep working on macOS. On Windows and Linux, logins that `keytar` stored aren't read, so run `backstage-cli auth login` again after upgrading. `backstage-cli auth logout` doesn't remove those earlier logins either, so log out before upgrading, or remove them afterwards with Windows Credential Manager or your Secret Service client. Tokens that earlier versions kept in files, because `keytar` couldn't be loaded, move to the credential store the first time they're read. On Linux, tokens go to the Secret Service (for example GNOME Keyring or KDE Wallet), or to files when no Secret Service is available. If `DBUS_SESSION_BUS_ADDRESS` points to a D-Bus session bus that accepts connections but never answers, such as a stale forwarded socket, `backstage-cli` commands that read, save or remove the stored login, including `auth login` and `auth logout`, hang, and neither Ctrl-C nor closing the terminal stops them. End them with `kill -9`, then unset the variable or point it to a working bus.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-node@0.4.0
  - @backstage/errors@1.4.1

## 0.1.7-next.1

### Patch Changes

- c97efda: `backstage-cli auth` now keeps its tokens in the system credential store through `@napi-rs/keyring` instead of the archived `keytar` package. `@napi-rs/keyring` ships prebuilt binaries, so installs no longer build `keytar` or print its `fs.R_OK` deprecation warning on Node.js 24. Logins stored by earlier versions keep working on macOS. On Windows and Linux, logins that `keytar` stored aren't read, so run `backstage-cli auth login` again after upgrading. `backstage-cli auth logout` doesn't remove those earlier logins either, so log out before upgrading, or remove them afterwards with Windows Credential Manager or your Secret Service client. Tokens that earlier versions kept in files, because `keytar` couldn't be loaded, move to the credential store the first time they're read. On Linux, tokens go to the Secret Service (for example GNOME Keyring or KDE Wallet), or to files when no Secret Service is available. If `DBUS_SESSION_BUS_ADDRESS` points to a D-Bus session bus that accepts connections but never answers, such as a stale forwarded socket, `backstage-cli` commands that read, save or remove the stored login, including `auth login` and `auth logout`, hang, and neither Ctrl-C nor closing the terminal stops them. End them with `kill -9`, then unset the variable or point it to a working bus.
- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.6

### Patch Changes

- 4d94005: Fixed `auth logout` so that it revokes the refresh token on the server. Previously the revocation request was rejected because it did not identify the CLI client, which left the session valid until it expired.
- 5fc15b7: Fixed `auth login` to include the CLI's client ID when exchanging authorization codes, supporting auth backends that enforce client ID binding.
- 9120c46: Updated dependency `glob` to `^14.0.0`.
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/errors@1.4.0

## 0.1.6-next.1

### Patch Changes

- 5fc15b7: Fixed `auth login` to include the CLI's client ID when exchanging authorization codes, supporting auth backends that enforce client ID binding.
- 9120c46: Updated dependency `glob` to `^14.0.0`.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/errors@1.4.0-next.0

## 0.1.6-next.0

### Patch Changes

- 4d94005: Fixed `auth logout` so that it revokes the refresh token on the server. Previously the revocation request was rejected because it did not identify the CLI client, which left the session valid until it expired.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.5

### Patch Changes

- 2a83a41: Switched to version 4 of `zod` for internal validation.
- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/errors@1.3.2

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/errors@1.3.2-next.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.4

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.4-next.0

## 0.1.3

### Patch Changes

- 696c78c: The `--help` output for commands now shows a generated usage line that lists the available flags and any positional arguments the command accepts.
- 2e6ffe6: Updated the standalone CLI executable to use the new CLI module runner.
- Updated dependencies
  - @backstage/cli-node@0.3.3

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/cli-node@0.3.2

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/cli-node@0.3.2-next.0

## 0.1.1

### Patch Changes

- 2e5c5f8: Bumped `glob` dependency from v7/v8/v11 to v13 to address security vulnerabilities in older versions. Bumped `rollup` from v4.27 to v4.59+ to fix a high severity path traversal vulnerability (GHSA-mw96-cpmx-2vgc).
- c705d44: Fixed `auth login` clearing previously configured action sources and other instance metadata when re-authenticating.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/cli-node@0.3.1

## 0.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/cli-node@0.3.1-next.1

## 0.1.1-next.1

### Patch Changes

- 2e5c5f8: Bumped `glob` dependency from v7/v8/v11 to v13 to address security vulnerabilities in older versions. Bumped `rollup` from v4.27 to v4.59+ to fix a high severity path traversal vulnerability (GHSA-mw96-cpmx-2vgc).

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.1-next.0
  - @backstage/errors@1.2.7

## 0.1.0

### Minor Changes

- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- a49a40d: Updated dependency `zod` to `^3.25.76 || ^4.0.0` & migrated to `/v3` or `/v4` imports.
- Updated dependencies
  - @backstage/cli-node@0.3.0
