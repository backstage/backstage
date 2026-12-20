---
'@backstage/cli-module-build': patch
---

In pnpm projects, the dist workspace that `build-workspace` and backend package builds create now has what `pnpm install --frozen-lockfile` needs: `pnpm-workspace.yaml`, the patch files and the pnpmfiles that the install reads, and a `pnpm-lock.yaml` without the dependencies of bundled packages such as the app, and without the workspace packages that the dist workspace doesn't contain. Packages that are repacked keep their `workspace:` and `catalog:` dependency ranges, so that workspace packages are linked rather than looked up in the registry. The backend `skeleton.tar.gz` also contains these files. A pnpmfile that loads other local files, or a patch file that is missing, fails the build with an error that names them, since only the pnpmfile itself is copied. Patch files and pnpmfiles that are symbolic links are copied as the files they point to, so that the links don't break outside the project.
