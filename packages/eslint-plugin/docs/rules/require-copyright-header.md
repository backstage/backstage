# require-copyright-header

Require a copyright header at the top of each file.

This rule isn't part of the recommended configuration, because the header is different for each project.

## Usage

Set the `header` option to the full comment that each file should start with, either one block comment or only line comments. `{{year}}` stands for a year: any four-digit year is accepted, and `--fix` writes the current one.

### ESLint

Add the rule to the flat config in your `eslint.config.js`:

```js
const backstage = require('@backstage/eslint-plugin');

module.exports = [
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    plugins: {
      '@backstage': backstage,
    },
    rules: {
      '@backstage/require-copyright-header': [
        'error',
        {
          header: `/*
 * Copyright {{year}} The Example Authors
 *
 * All rights reserved.
 */`,
        },
      ],
    },
  },
];
```

To lint TypeScript files, your config also needs a parser for them, such as `@typescript-eslint/parser`.

In an `.eslintrc.js`, add `'@backstage'` to `plugins` and use the same `rules` entry.

To share the header with other tools, keep it in a file and read it with `fs.readFileSync`.

### Oxlint

With the configuration factory of `@backstage/cli-module-oxlint`, the rule is available as `backstage/require-copyright-header`:

```js
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  rules: {
    'backstage/require-copyright-header': [
      'error',
      { header: '// Copyright {{year}} The Example Authors' },
    ],
  },
});
```

## Rule Details

The header must come before any code, and can't share its lines with other comments. A shebang line, other comments, and directives such as `'use strict'` may come before it. Line endings and trailing whitespace are ignored, and so are empty files.

Examples of **incorrect** code for this rule, with the header `// Copyright {{year}} The Example Authors`:

```js
import { example } from './example';
```

```js
// Copyright 2020 Someone Else

import { example } from './example';
```

Examples of **correct** code for this rule:

```js
// Copyright 2020 The Example Authors

import { example } from './example';
```

```js
#!/usr/bin/env node
// Copyright 2026 The Example Authors

import { example } from './example';
```

## Fixing

With `--fix`, a missing header is added at the top of the file, after the shebang line if there is one.

If the comments at the top of the file already mention a copyright or a license, the problem is reported but not fixed, because the notice might belong to someone else. Update the notice yourself, or keep it and turn the rule off for that file. A header that comes after code isn't moved either.

Files with a Jest setting such as `@jest-environment` in a comment aren't fixed. Jest only reads these from a block comment at the very top of a file, so add the header below that comment yourself.
