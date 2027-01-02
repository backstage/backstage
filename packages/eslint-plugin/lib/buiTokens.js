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

const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');

/**
 * @typedef Stylesheet
 * @type {object}
 * @property {string} file - Absolute path
 * @property {Set<string>} defined - The `--bui-*` tokens that the file sets
 * @property {{ token: string, line: number }[]} reads - The `--bui-*` tokens that the file reads
 * @property {string[]} imports - Absolute paths of the local files it imports
 */

/** @type {Map<string, { stamp: string, stylesheet: Stylesheet }>} */
const cache = new Map();

/**
 * Blanks out comments but keeps the line breaks, so that line numbers still
 * match. Strings are matched first, since they can contain comment markers.
 *
 * @param {string} css
 */
function stripComments(css) {
  return css.replace(
    /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\//g,
    match => (match.startsWith('/*') ? match.replace(/[^\n]/g, ' ') : match),
  );
}

/**
 * @param {string} file
 * @returns {Stylesheet | undefined}
 */
function readStylesheet(file) {
  let stamp;
  try {
    const stat = fs.statSync(file);
    if (!stat.isFile()) {
      return undefined;
    }
    stamp = `${stat.mtimeMs}:${stat.size}`;
  } catch {
    return undefined;
  }

  // Editors keep ESLint running, so notice when a file changes
  const cached = cache.get(file);
  if (cached?.stamp === stamp) {
    return cached.stylesheet;
  }

  const css = stripComments(fs.readFileSync(file, 'utf8'));

  /** @type {Stylesheet} */
  const stylesheet = { file, defined: new Set(), reads: [], imports: [] };

  for (const match of css.matchAll(
    /(--bui-[\w-]+)\s*:|@property\s+(--bui-[\w-]+)/g,
  )) {
    stylesheet.defined.add(match[1] ?? match[2]);
  }

  let line = 1;
  let position = 0;
  for (const match of css.matchAll(/var\(\s*(--bui-[\w-]+)/gi)) {
    const end = match.index + match[0].length;
    line += css.slice(position, end).split('\n').length - 1;
    position = end;
    stylesheet.reads.push({ token: match[1], line });
  }

  // Matches both `@import './a.css'` and `composes: a from './a.css'`
  for (const match of css.matchAll(
    /(?:@import\s*(?:url\(\s*)?["']?|\sfrom\s+["'])([^"')\s;]+)/g,
  )) {
    stylesheet.imports.push(path.resolve(path.dirname(file), match[1]));
  }

  cache.set(file, { stamp, stylesheet });
  return stylesheet;
}

/**
 * Reads a stylesheet along with all local stylesheets that it imports.
 *
 * @param {string} entry - Absolute path
 * @returns {Stylesheet[]}
 */
function readStylesheets(entry) {
  const stylesheets = [];
  const files = new Set([entry]);
  for (const file of files) {
    const stylesheet = readStylesheet(file);
    if (stylesheet) {
      stylesheets.push(stylesheet);
      stylesheet.imports.forEach(imported => files.add(imported));
    }
  }
  return stylesheets;
}

/**
 * Returns the tokens defined by the `@backstage/ui` version that the given file
 * uses, or undefined if it's not installed.
 *
 * @param {string} filename
 * @returns {Set<string> | undefined}
 */
function getDefinedTokens(filename) {
  let entry;
  try {
    entry = createRequire(filename).resolve('@backstage/ui/css/styles.css');
  } catch {
    return undefined;
  }
  const tokens = new Set(
    readStylesheets(entry).flatMap(({ defined }) => [...defined]),
  );
  return tokens.size > 0 ? tokens : undefined;
}

/**
 * @callback StylesheetVisitor
 * @param {import('estree').Node} node
 * @param {{ defined: string[], reads: { token: string, location: string }[] }} tokens
 */

/**
 * Visits the local stylesheets that a JavaScript or TypeScript file imports.
 *
 * ESLint doesn't lint CSS, so this is how rules get to see it. Problems are
 * reported on the import, and `location` says where in the CSS they are.
 *
 * @param {import('eslint').Rule.RuleContext} context
 * @param {StylesheetVisitor} visitor
 * @returns {import('eslint').Rule.RuleListener}
 */
function visitStylesheetImports(context, visitor) {
  const dir = path.dirname(context.physicalFilename);

  /** @param {import('estree').Node | null | undefined} source */
  function visit(source) {
    if (source?.type !== 'Literal' || typeof source.value !== 'string') {
      return;
    }
    const importPath = source.value.replace(/\?.*$/, '');
    if (!/^\.{1,2}\/.*\.css$/.test(importPath)) {
      return;
    }
    const stylesheets = readStylesheets(path.resolve(dir, importPath));
    visitor(source, {
      defined: stylesheets.flatMap(({ defined }) => [...defined]),
      reads: stylesheets.flatMap(({ file, reads }) => {
        const relative = path.relative(dir, file).replaceAll(path.sep, '/');
        return reads.map(({ token, line }) => ({
          token,
          location: ` in ${relative}:${line}`,
        }));
      }),
    });
  }

  return {
    ImportDeclaration: node => visit(node.source),
    ExportAllDeclaration: node => visit(node.source),
    ExportNamedDeclaration: node => visit(node.source),
    ImportExpression: node => visit(node.source),
    CallExpression(node) {
      if (node.callee.type === 'Identifier' && node.callee.name === 'require') {
        visit(node.arguments[0]);
      }
    },
  };
}

module.exports = { getDefinedTokens, visitStylesheetImports };
