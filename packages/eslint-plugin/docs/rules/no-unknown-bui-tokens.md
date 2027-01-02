# no-unknown-bui-tokens

Disallows reading `--bui-*` CSS tokens that the installed version of `@backstage/ui` does not define.

When a token is missing, the browser uses the fallback value or drops the declaration. There is no error, so this is easy to miss after a token has been renamed or removed.

## Rule Details

This rule looks for `var(--bui-*)` in strings and template literals, and in CSS files imported with a relative path. The tokens are compared with `css/styles.css` of the `@backstage/ui` version that the package uses. Nothing is reported if `@backstage/ui` isn't installed.

ESLint doesn't lint CSS files, so problems in them are reported on the import:

```text
'--bui-bg-surface-0' in Card.module.css:12 is not defined by the installed version of @backstage/ui. Use '--bui-bg-app' instead.
```

Examples of **incorrect** code for this rule:

```js
const style = { background: 'var(--bui-bg-surface-0)' };
```

```js
// Card.module.css contains `border-color: var(--bui-border, #ccc);`
import styles from './Card.module.css';
```

Examples of **correct** code for this rule:

```js
const style = { background: 'var(--bui-bg-app)' };
```

```js
// Only the part before the expression is checked
const style = { color: `var(--bui-gray-${level})` };
```

```js
// The token is set in the same file
const style = { '--bui-card-width': '10rem', width: 'var(--bui-card-width)' };
```

## Limitations

- CSS files are only checked if a JavaScript or TypeScript file, or another checked CSS file, imports them with a relative path.
- A custom property has to be set in the linted file, or in a CSS file that it imports. If it's only set somewhere else, reading it is reported. Register it with `@property` in the CSS file that reads it, or use a prefix of your own instead of `--bui-` for custom properties that don't come from `@backstage/ui`.
- A string that only contains a token name, such as `const token = '--bui-card-width'`, counts as setting that token.
- To ignore a problem in a CSS file, add an `eslint-disable-next-line` comment above its import. It applies to the whole CSS file.
