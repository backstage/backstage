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

import type { LoaderContext, RawSourceMap } from '@rspack/core';
import postcss from 'postcss';

/**
 * Rspack loader that fails the build for CSS files with syntax errors, like
 * css-loader. Rspack doesn't report them, and since stylesheets are merged
 * before they are minified, an error in one file can break the styles of others.
 */
export default function cssSyntaxLoader(
  this: LoaderContext,
  css: string,
  map?: string | RawSourceMap,
) {
  postcss.parse(css, { from: this.resourcePath, map: false });
  this.callback(null, css, map);
}

// The bundler config refers to the loader by path. Reading the path from the
// loader function also keeps the function in the build output.
cssSyntaxLoader.path = __filename;
