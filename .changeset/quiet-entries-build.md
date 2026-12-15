---
'@backstage/cli-module-build': minor
---

**BREAKING**: Library and plugin builds without an `exports` map now build from `module` if present, otherwise from `main`. They default to `src/index.ts` only when both fields are absent. Backend applications and CLI packages still use `src/index.ts` without an exports map.

Include the file extension in the source path. The build clears `dist/` before reading its inputs. Move any `dist/` paths from `module` and `main` to `publishConfig` and point `main` at your source file, for example `"main": "src/index.tsx"`. A top-level `module` always takes precedence over `main`.

Repository builds now honor `--role` in package build scripts when selecting entry points and output formats. Script entries also support `.mjs`, `.mts`, `.cjs`, and `.cts`.
