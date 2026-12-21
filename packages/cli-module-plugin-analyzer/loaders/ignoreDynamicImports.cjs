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

const { init, parse } = require('es-module-lexer');

// Run after transpilation, so import positions refer to plain JavaScript.
module.exports = async function ignoreDynamicImports(source) {
  if (!source.includes('import')) return source;
  await init;
  const [imports] = parse(source);
  let result = source;
  for (const { d } of imports.reverse()) {
    if (d >= 0) {
      result = `${result.slice(
        0,
        d + 1,
      )}/* webpackIgnore: true */${result.slice(d + 1)}`;
    }
  }
  return result;
};
