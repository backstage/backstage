---
'@backstage/cli-module-build': minor
---

**BREAKING**: The frontend bundler now uses the built-in CSS support of Rspack instead of `css-loader` and `style-loader`, which are no longer maintained. Builds with `LEGACY_WEBPACK_BUILD` still use them. Imports of CSS files and CSS modules work as before, apart from these differences:

- The generated class names of CSS modules are different. Don't rely on them, for example in end-to-end tests or in other stylesheets.
- `require()` of a CSS module gives the class names directly, instead of in a `default` property.
- Stylesheets of lazy-loaded parts of the app are added after Material UI v4 styles instead of before them, so they win when selectors have the same specificity. To give Material UI v4 styles precedence, put your CSS in a cascade layer with `@layer`.
- An `@import` rule after other rules in a CSS file fails the build. Move it to the top of the file.
- A CSS file that is reached through several `@import` rules is now included only once, at the position of its first import, instead of also at its last. If its styles should override another file, only import it after that file.
- `url()` paths to files lose their fragment, such as `#icon` in `url(./sprite.svg#icon)`. Use a separate file for each image instead.
- A `/* webpackIgnore: true */` comment only works directly before a `url()`, and no longer on the line before the declaration.
- `composes` with a class that doesn't exist in the file no longer fails the build.
- A `url()` inside an `@value` definition is no longer resolved, so the file is missing from the build. Write the `url()` directly in the declaration instead.
- Paths that start with `~` are deprecated. In `@import` and `url()` they log a warning, which fails builds when the `CI` environment variable is set, and in `composes` and `@value` they fail the build. Remove the `~`.
- Styles no longer have source maps in development, so browser dev tools show the generated CSS instead of the original file. Production builds still have them.
