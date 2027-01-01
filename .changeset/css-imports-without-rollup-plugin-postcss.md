---
'@backstage/cli-module-build': minor
---

**BREAKING**: Package builds now handle CSS imports with `postcss-modules` directly instead of `rollup-plugin-postcss`, which is no longer maintained. The class names of CSS modules stay the same. A `composes` or `@value` import of a file that doesn't exist now fails the build instead of only logging an error, and imported values are now also replaced in selectors. CSS files no longer have a named `stylesheet` export.

Package builds still compile Sass, Less and Stylus files if the package has `sass`, `less` or `stylus` installed. This now also works with Sass 2, but no longer with `node-sass` or versions of `sass` before 1.45. The styles of CSS modules in these languages, such as `*.module.scss`, never applied in package builds, because their class names contained dots. They now do.

PostCSS config files in the directory of a CSS file or above it still apply, but are now found and loaded with `postcss-load-config` 6. It also finds `postcss.config.mjs` and TypeScript config files, and resolves plugins named in a config file relative to that file. A `.postcssrc` file without an extension must now contain JSON.
