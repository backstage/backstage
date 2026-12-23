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

// @ts-check

const YEAR_PLACEHOLDER = '{{year}}';

// Only line comments, or one closed block comment. The fix would break the
// code with anything else.
const HEADER_PATTERN =
  '^\\s*(//.*(\\r?\\n\\s*//.*)*|/\\*((?!\\*/)[\\s\\S])*\\*/)\\s*$';

/**
 * Makes texts comparable regardless of line endings and trailing whitespace.
 * @param {string} text
 */
function normalize(text) {
  return text.replace(/\r\n/g, '\n').replace(/[^\S\n]+$/gm, '');
}

/**
 * Creates a pattern that matches the header on lines of its own, with any year.
 * @param {string} header
 */
function createHeaderPattern(header) {
  const source = normalize(header)
    .split(YEAR_PLACEHOLDER)
    .map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\d{4}');
  return new RegExp(`^${source}$`, 'm');
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require a copyright header at the top of each file.',
      url: 'https://github.com/backstage/backstage/blob/master/packages/eslint-plugin/docs/rules/require-copyright-header.md',
    },
    fixable: 'code',
    messages: {
      missing: 'This file does not start with the required copyright header.',
      different:
        'The copyright or license comment at the top of this file is not the required copyright header.',
      misplaced: 'The copyright header must come before the code.',
    },
    schema: {
      type: 'array',
      minItems: 1,
      maxItems: 1,
      items: [
        {
          type: 'object',
          properties: {
            header: { type: 'string', pattern: HEADER_PATTERN },
          },
          required: ['header'],
          additionalProperties: false,
        },
      ],
    },
  },

  create(context) {
    // Oxlint doesn't validate the options if there are none
    if (!context.options.length) {
      throw new Error('The `header` option is required.');
    }

    /** @type {string} */
    const header = context.options[0].header.trim();
    const { sourceCode } = context;
    const { text } = sourceCode;

    return {
      Program(node) {
        if (!text.trim()) {
          return;
        }

        // Where the program node starts depends on the parser and the ESLint
        // version, so the top of the file ends at the first statement. It
        // includes directives such as 'use strict'.
        const statement = node.body.find(
          child => !('directive' in child && child.directive),
        );
        const topEnd = statement?.range?.[0] ?? text.length;
        const shebang = text.match(/^#!.*(\r?\n)?/)?.[0] ?? '';
        const top = text.slice(shebang.length, topEnd);

        const pattern = createHeaderPattern(header);
        if (pattern.test(normalize(top))) {
          return;
        }

        // Reported where the code starts, so that a disable comment at the top
        // of the file applies. Oxlint doesn't apply them to the end of the file,
        // so files without code are reported at the last character.
        const loc = sourceCode.getLocFromIndex(
          node.body[0]?.range?.[0] ?? text.length - 1,
        );

        // An existing notice may belong to someone else, so it's never changed.
        // The name of this rule in a disable comment isn't a notice.
        if (/(?<!require-)copyright|licen[cs]e|©|(?<!\w)\(c\)/i.test(top)) {
          context.report({ loc, messageId: 'different' });
          return;
        }

        // Adding the header here would leave the file with two of them.
        const comments = sourceCode
          .getAllComments()
          .map(comment => (comment.range ? text.slice(...comment.range) : ''))
          .join('\n');
        if (pattern.test(normalize(comments))) {
          context.report({ loc, messageId: 'misplaced' });
          return;
        }

        context.report({
          loc,
          messageId: 'missing',
          fix(fixer) {
            // Jest only reads pragmas from a block comment at the very top of
            // the file, so a header above it would turn them off.
            if (top.includes('@jest-')) {
              return null;
            }

            const eol = text.includes('\r\n') ? '\r\n' : '\n';
            const rest = text.slice(shebang.length);
            const before = shebang && !shebang.endsWith('\n') ? eol : '';
            const after = !rest || /^\r?\n/.test(rest) ? eol : eol + eol;
            const newHeader = header
              .replaceAll(YEAR_PLACEHOLDER, String(new Date().getFullYear()))
              .replace(/\r?\n/g, eol);

            return fixer.insertTextAfterRange(
              [0, shebang.length],
              before + newHeader + after,
            );
          },
        });
      },
    };
  },
};
