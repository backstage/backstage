---
'@backstage/cli': patch
'@backstage/cli-module-build': patch
'@backstage/cli-module-config': patch
'@backstage/cli-module-migrate': patch
'@backstage/repo-tools': patch
'@backstage/eslint-plugin': patch
'@backstage/e2e-test-utils': patch
'@backstage/backend-defaults': patch
'@backstage/backend-dynamic-feature-service': patch
'@backstage/plugin-devtools-backend': patch
---

Updated the `@manypkg/get-packages` dependency to version 3, which is a pure ESM package and reports the monorepo root package separately from the workspace package list. Since these packages ship CommonJS builds that `require()` it, this release effectively needs a Node.js version with support for `require()` of ES modules, which means 20.19+ or 22.12+. One consequence to be aware of: the monorepo tool is detected from the root `package.json` and the lockfile next to it (such as `yarn.lock`, `package-lock.json` or `pnpm-workspace.yaml`). If a workspace is copied without its lockfile (for example in a Docker build stage), Backstage commands and repo tooling that resolve the workspace now fail with a clear error instead of silently treating the workspace as a single package, while long-running services discover workspace packages directly from the `workspaces` field instead of failing or missing packages.
