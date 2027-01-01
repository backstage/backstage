/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { Linter, Rule, RuleTester } from 'eslint';
import rule from '../rules/require-copyright-header';

// ESLint 8 only has the flat config rule tester behind this entry point, and
// later versions export it as `RuleTester`.
const FlatRuleTester: typeof RuleTester =
  require('eslint/use-at-your-own-risk').FlatRuleTester ?? RuleTester;

const RULE = 'require-copyright-header';

const year = new Date().getFullYear();
const options = [
  {
    header: `/*
 * Copyright {{year}} The Example Authors (example.com)
 *
 * All rights reserved.
 */
`,
  },
];
const lineOptions = [
  { header: '// Copyright {{year}} Example\n// All rights reserved.' },
];

const headerFor = (y: number) => `/*
 * Copyright ${y} The Example Authors (example.com)
 *
 * All rights reserved.
 */`;
const header = headerFor(year);
const crlf = (text: string) => text.replace(/\n/g, '\r\n');

new FlatRuleTester().run(RULE, rule, {
  valid: [
    { code: `${header}\n\nfoo();\n`, options },
    { code: `${headerFor(1999)}\nfoo();\n`, options },
    { code: `${header} foo();\n`, options },
    { code: header, options },
    { code: crlf(`${header}\n\nfoo();\n`), options },
    { code: `${header}\n\nfoo();\n`, options: [{ header: crlf(header) }] },
    { code: `${header.replace(/ \*\n/, ' *  \n')}\n\nfoo();\n`, options },
    { code: `#!/usr/bin/env node\n${header}\n\nfoo();\n`, options },
    { code: `\n// @ts-check\n\n${header}\n\nfoo();\n`, options },
    {
      code: `// Copyright 2020 Example\n// All rights reserved.\n\nfoo();\n`,
      options: lineOptions,
    },
    { code: `'use strict';\n${header}\n\nfoo();\n`, options },
    { code: '', options },
    { code: '\n', options },
    {
      code: `/* eslint-disable rule-to-test/${RULE} */\n\nfoo();\n`,
      options,
    },
    { code: `/* eslint-disable rule-to-test/${RULE} */`, options },
    {
      code: `// eslint-disable-next-line rule-to-test/${RULE}\n'use strict';\nfoo();\n`,
      options,
    },
    {
      code: `// eslint-disable-next-line rule-to-test/${RULE}\nfoo();\n`,
      options,
    },
  ],
  invalid: [
    {
      code: 'foo();\n',
      options,
      errors: [{ messageId: 'missing', line: 1, column: 1 }],
      output: `${header}\n\nfoo();\n`,
    },
    {
      code: '\nfoo();\n',
      options,
      errors: [{ messageId: 'missing', line: 2, column: 1 }],
      output: `${header}\n\nfoo();\n`,
    },
    {
      code: 'foo();\nbar();\n',
      options: lineOptions,
      errors: [{ messageId: 'missing' }],
      output: `// Copyright ${year} Example\n// All rights reserved.\n\nfoo();\nbar();\n`,
    },
    {
      code: "'use strict';\n\nfoo();\n",
      options,
      errors: [{ messageId: 'missing', line: 1 }],
      output: `${header}\n\n'use strict';\n\nfoo();\n`,
    },
    {
      code: '#!/usr/bin/env node\nfoo();\n',
      options,
      errors: [{ messageId: 'missing', line: 2 }],
      output: `#!/usr/bin/env node\n${header}\n\nfoo();\n`,
    },
    {
      code: '#!/usr/bin/env node',
      options,
      errors: [{ messageId: 'missing' }],
      output: `#!/usr/bin/env node\n${header}\n`,
    },
    {
      code: crlf('foo();\nbar();\n'),
      options,
      errors: [{ messageId: 'missing' }],
      output: crlf(`${header}\n\nfoo();\nbar();\n`),
    },
    {
      // Other comments are kept
      code: '/** Does things. */\nfoo();\n',
      options,
      errors: [{ messageId: 'missing', line: 2 }],
      output: `${header}\n\n/** Does things. */\nfoo();\n`,
    },
    {
      code: '// Only a comment\n',
      options,
      errors: [{ messageId: 'missing' }],
      output: `${header}\n\n// Only a comment\n`,
    },
    {
      // Adding another header would leave two of them
      code: `bar();\n${header}\n\nfoo();\n`,
      options,
      errors: [{ messageId: 'misplaced', line: 1 }],
      output: null,
    },
    {
      // The name of the rule isn't a notice
      code: `// eslint-disable-next-line rule-to-test/${RULE}\n\nfoo();\n`,
      options,
      errors: [{ messageId: 'missing', line: 3 }],
      output: `${header}\n\n// eslint-disable-next-line rule-to-test/${RULE}\n\nfoo();\n`,
    },
    {
      // Jest ignores pragmas that come after another comment
      code: '/** @jest-environment jsdom */\nfoo();\n',
      options,
      errors: [{ messageId: 'missing' }],
      output: null,
    },
    {
      code: '// Calls foo(c)\nfoo(c);\n',
      options,
      errors: [{ messageId: 'missing' }],
      output: `${header}\n\n// Calls foo(c)\nfoo(c);\n`,
    },
    {
      // Existing notices are never changed
      code: '/* Copyright 2020 Someone Else */\nfoo();\n',
      options,
      errors: [{ messageId: 'different', line: 2, column: 1 }],
      output: null,
    },
    {
      code: "'use strict';\n/* Copyright 2020 Someone Else */\nfoo();\n",
      options,
      errors: [{ messageId: 'different', line: 1 }],
      output: null,
    },
    {
      code: '// SPDX-License-Identifier: MIT\nfoo();\n',
      options,
      errors: [{ messageId: 'different' }],
      output: null,
    },
    {
      code: '/* (c) 2014 Someone Else */\nfoo();\n',
      options,
      errors: [{ messageId: 'different' }],
      output: null,
    },
    {
      code: `foo();\n// Copyright 2020 Example\n// All rights reserved.\n`,
      options: lineOptions,
      errors: [{ messageId: 'misplaced' }],
      output: null,
    },
    {
      // A header in a string isn't the header of the file
      code: `foo(\`\n${header}\n\`);\n`,
      options,
      errors: [{ messageId: 'missing' }],
      output: `${header}\n\nfoo(\`\n${header}\n\`);\n`,
    },
    {
      // The header has to be on lines of its own
      code: '// Copyright 2020 Example\n// All rights reserved. Not.\nfoo();\n',
      options: lineOptions,
      errors: [{ messageId: 'different' }],
      output: null,
    },
  ],
});

describe('options', () => {
  const linter = new Linter({ configType: 'flat' });
  const verify = (ruleConfig: unknown) => {
    const config: Linter.FlatConfig = {
      plugins: { test: { rules: { [RULE]: rule } } },
      rules: { [`test/${RULE}`]: ruleConfig as Linter.RuleEntry },
    };
    return linter.verify('foo();', config as Linter.Config);
  };

  it.each([
    [[]],
    [[{}]],
    [[{ header: 'Copyright {{year}} Example' }]],
    [[{ header: '/* Copyright {{year}} Example' }]],
    [[{ header: '/* Copyright {{year}} Example */ foo();' }]],
    [[{ header: '// Copyright {{year}} Example\nAll rights reserved.' }]],
    [[{ header, other: true }]],
  ])('rejects %j', invalidOptions => {
    expect(() => verify(['error', ...invalidOptions])).toThrow(`test/${RULE}`);
  });

  it('explains that the header is missing if the linter has not', () => {
    const context = { options: [] } as unknown as Rule.RuleContext;
    expect(() => rule.create(context)).toThrow(
      'The `header` option is required.',
    );
  });

  it('needs no options when turned off', () => {
    expect(verify('off')).toEqual([]);
  });
});
