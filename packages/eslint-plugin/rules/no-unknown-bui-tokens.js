/*
 * Copyright 2027 The Backstage Authors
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

const {
  getDefinedTokens,
  visitStylesheetImports,
} = require('../lib/buiTokens');

/**
 * Tokens that were renamed in `@backstage/ui`, for a more helpful message.
 *
 * @type {Record<string, string>}
 */
const RENAMED_TOKENS = {
  '--bui-bg-surface-0': '--bui-bg-app',
  '--bui-bg-surface-1': '--bui-bg-neutral-1',
  '--bui-bg-surface-2': '--bui-bg-neutral-2',
  '--bui-bg-surface-3': '--bui-bg-neutral-3',
  '--bui-bg-neutral-0': '--bui-bg-app',
  '--bui-bg-neutral-on-surface-0': '--bui-bg-neutral-1',
  '--bui-bg-neutral-on-surface-1': '--bui-bg-neutral-2',
  '--bui-bg-neutral-on-surface-2': '--bui-bg-neutral-3',
  '--bui-bg-neutral-on-surface-3': '--bui-bg-neutral-4',
  '--bui-border': '--bui-border-2',
};

/**
 * Returns the name of the method that a string is an argument of, if any. Looks
 * through concatenation, as in `style.getPropertyValue('--bui-gray-' + level)`.
 *
 * @param {import('eslint').Rule.Node} node
 */
function getMethodName(node) {
  let { parent } = node;
  while (['BinaryExpression', 'TemplateLiteral'].includes(parent.type)) {
    parent = parent.parent;
  }
  return parent.type === 'CallExpression' &&
    parent.callee.type === 'MemberExpression' &&
    parent.callee.property.type === 'Identifier'
    ? parent.callee.property.name
    : undefined;
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow reading Backstage UI CSS tokens that the installed version of `@backstage/ui` does not define.',
      url: 'https://github.com/backstage/backstage/blob/master/packages/eslint-plugin/docs/rules/no-unknown-bui-tokens.md',
    },
    messages: {
      unknown:
        "'{{token}}'{{location}} is not defined by the installed version of @backstage/ui.{{hint}}",
    },
    schema: [],
  },

  create(context) {
    /** @type {{ node: import('estree').Node, token: string, partial?: boolean, location?: string }[]} */
    const reads = [];
    /**
     * Tokens that this file, or a stylesheet that it imports, sets itself.
     *
     * @type {Set<string>}
     */
    const defined = new Set();

    /**
     * The same, but for dynamic names such as `--bui-column-${index}`.
     *
     * @type {Set<string>}
     */
    const definedPrefixes = new Set();

    /**
     * @param {import('eslint').Rule.Node} node
     * @param {string} value
     * @param {boolean} isDynamic - Whether more text is added after the value
     */
    function visitString(node, value, isDynamic) {
      for (const match of value.matchAll(/(var\(\s*)?(--bui-[\w-]*)(\s*:)?/g)) {
        const [text, isVar, token, isDeclaration] = match;
        const isName = token === value;
        const method = isName ? getMethodName(node) : undefined;
        const partial = isDynamic && match.index + text.length === value.length;
        if (isVar || method === 'getPropertyValue') {
          reads.push({ node, token, partial });
        } else if (isDeclaration || (isName && method !== 'removeProperty')) {
          // Inline CSS, or the name for example in a `style` prop
          if (!partial) {
            defined.add(token);
          } else if (token !== '--bui-') {
            definedPrefixes.add(token);
          }
        }
      }
    }

    return {
      ...visitStylesheetImports(context, (node, stylesheets) => {
        stylesheets.defined.forEach(token => defined.add(token));
        reads.push(...stylesheets.reads.map(read => ({ node, ...read })));
      }),
      Literal(node) {
        if (typeof node.value === 'string') {
          const isDynamic =
            node.parent.type === 'BinaryExpression' &&
            node.parent.operator === '+';
          visitString(node, node.value, isDynamic);
        }
      },
      TemplateElement(node) {
        visitString(node, node.value.cooked ?? '', !node.tail);
      },
      'Program:exit'() {
        if (reads.length === 0) {
          return;
        }
        const known = getDefinedTokens(context.physicalFilename);
        if (!known) {
          return;
        }
        const all = [...known, ...defined, ...definedPrefixes];

        for (const { node, token, partial, location = '' } of reads) {
          if (
            known.has(token) ||
            defined.has(token) ||
            [...definedPrefixes].some(prefix => token.startsWith(prefix)) ||
            (partial && all.some(name => name.startsWith(token)))
          ) {
            continue;
          }
          const replacement = RENAMED_TOKENS[token];
          context.report({
            node,
            messageId: 'unknown',
            data: {
              token: partial ? `${token}*` : token,
              location,
              hint:
                replacement && known.has(replacement)
                  ? ` Use '${replacement}' instead.`
                  : '',
            },
          });
        }
      },
    };
  },
};
