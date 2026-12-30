---
'@backstage/create-app': patch
---

New apps now run the scripts of the CI workflow with `node --run`, and declare the ESLint module and the type packages that are looked up from the root of the app. Existing apps keep working without changes. If you use a package manager layout without hoisting, add `@backstage/cli-module-eslint`, `@types/node`, `@types/react`, and `@types/webpack-env` to the `devDependencies` of the root `package.json`.
