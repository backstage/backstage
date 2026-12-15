---
'@backstage/cli-module-build': minor
---

**BREAKING**: Library and plugin builds without `exports` now build from `module` if present, otherwise from `main`. They default to `src/index.ts` only when both fields are absent. Backend applications and CLI packages still use `src/index.ts` without an exports map.

Use a source path ending in `.js`, `.jsx`, `.ts`, or `.tsx`. The build clears `dist/` before reading its inputs. Move any `dist/` paths from `module` and `main` to `publishConfig` and point `main` at your source file, for example `"main": "src/index.tsx"`.

Keep imported assets under the entry point’s directory. Builds now fail if copying an asset would write outside `dist/`.

Repository builds now honor `--role` in package build scripts when selecting entry points and output formats.
