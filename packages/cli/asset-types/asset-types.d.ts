/*
 * Copyright 2020 The Backstage Authors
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

/* eslint-disable @backstage/no-undeclared-imports */

/// <reference types="node" />
/// <reference types="react" />
/// <reference types="react-dom" />

declare module '*.bmp' {
  const src: string;
  export default src;
}

declare module '*.gif' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.md' {
  const src: string;
  export default src;
}

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.webp' {
  const src: string;
  export default src;
}

declare module '*.ico' {
  const src: string;
  export default src;
}

declare module '*.yaml' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.eot' {
  const src: string;
  export default src;
}

declare module '*.woff' {
  const src: string;
  export default src;
}

declare module '*.woff2' {
  const src: string;
  export default src;
}

declare module '*.ttf' {
  const src: string;
  export default src;
}

declare module '*.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '*.scss' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '*.sass' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '*.module.scss' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module '*.module.sass' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

// NOTE(freben): Both the fix, and the placement of the fix, are not great.
//
// The fix is because the PositionError was renamed to
// GeolocationPositionError outside of our control, and react-use is dependent
// on the old name.
//
// The placement is because it's the one location we have at the moment, where
// a central .d.ts file is imported by the frontend and can be amended.
//
// After both TS and react-use are bumped high enough, this should be removed.
type PositionError = GeolocationPositionError;

// Ambient declarations for untyped dependencies that are shared between the
// CLI packages and plugins that consume their source. These used to live in
// `@backstage/cli/src/types.d.ts` and
// `@backstage/cli-module-actions/src/lib/declarations.d.ts`, where they only
// reached the programs of packages that happened to include those sources.
// Keeping them here together with the `files` entry in
// `@backstage/cli/config/tsconfig.json` makes them available to every
// TypeScript program that extends the shared base config.
//
// NOTE: TypeScript lets a config that extends another override the base's
// `files` list entirely. A config that declares its own `files` must add this
// file to that list to keep these declarations available.

declare module 'rollup/parseAst' {
  export function parseAst(code: string): any;
  export function parseAstAsync(code: string): any;
}

declare module '@rollup/plugin-yaml';
declare module 'react-dev-utils/formatWebpackMessages' {
  export default function (stats: any): {
    errors: string[];
    warnings: string[];
  };
}

declare module 'react-dev-utils/openBrowser' {
  export default function (url: string): boolean;
}

declare module 'react-dev-utils/FileSizeReporter' {
  export interface OpaqueFileSizes {
    root: string;
    sizes: Record<string, number>;
  }

  /**
   * Captures JS and CSS asset sizes inside the passed `buildFolder`. Save the
   * result value to compare it after the build.
   */
  export function measureFileSizesBeforeBuild(
    buildFolder: string,
  ): Promise<OpaqueFileSizes>;

  /**
   * Prints the JS and CSS asset sizes after the build, and includes a size
   * comparison with `previousFileSizes` that were captured earlier using
   * `measureFileSizesBeforeBuild()`. `maxBundleGzipSize` and
   * `maxChunkGzipSize` may optionally be specified to display a warning when
   * the main bundle or a chunk exceeds the specified size (in bytes).
   */
  export function printFileSizesAfterBuild(
    stats: import('@rspack/core').Stats,
    previousFileSizes: OpaqueFileSizes,
    buildFolder: string,
    maxBundleGzipSize?: number,
    maxChunkGzipSize?: number,
  ): void;
}

declare module 'mini-css-extract-plugin' {
  import webpack = require('webpack');

  /**
   * Lightweight CSS extraction webpack plugin.
   *
   * This plugin extracts CSS into separate files. It creates a CSS file per JS file which
   * contains CSS. It supports On-Demand-Loading of CSS and SourceMaps.
   *
   * Configuration Detail: https://github.com/webpack-contrib/mini-css-extract-plugin#configuration
   */
  export default class MiniCssExtractPlugin {
    /**
     * Webpack loader always used at the end of loaders list (ie. array index zero).
     */
    static loader: string;

    constructor(options?: MiniCssExtractPlugin.PluginOptions);

    /**
     * Apply the plugin
     */
    apply(compiler: webpack.Compiler): void;
  }

  namespace MiniCssExtractPlugin {
    interface PluginOptions {
      /**
       * Works like [`output.filename`](https://webpack.js.org/configuration/output/#outputfilename).
       */
      filename?: Required<webpack.Configuration>['output']['filename'];
      /**
       * Works like [`output.chunkFilename`](https://webpack.js.org/configuration/output/#outputchunkfilename).
       */
      chunkFilename?: string;
      /**
       * For projects where CSS ordering has been mitigated through consistent
       * use of scoping or naming conventions, the CSS order warnings can be
       * disabled by setting this flag to true.
       */
      ignoreOrder?: boolean;
      /**
       * Specify where to insert the link tag.
       *
       * A string value specifies a DOM query for a parent element to attach
       * CSS to. A function allows to override default behavior for non-entry
       * CSS chunks. This code will run in the browser alongside your
       * application. It is recommend to only use ECMA 5 features and syntax.
       * The function won't have access to the scope of the webpack
       * configuration module.
       *
       * @default function() { document.head.appendChild(linkTag); }
       */
      insert?: string | ((linkTag: any) => void);
      /**
       * Specify additional html attributes to add to the link tag.
       *
       * Note: These are only applied to dynamically imported css chunks. To modify
       * link attributes for entry CSS chunks, please use html-webpack-plugin.
       */
      attributes?: Record<string, any>;
      /**
       * This option allows loading asynchronous chunks with a custom link type, such as
       * `<link type="text/css" ...>`.
       *
       * `false` disables the link `type` attribute.
       *
       * @default 'text/css'
       */
      linkType?: string | false | 'text/css';
    }
    interface LoaderOptions {
      /**
       * Overrides [`output.publicPath`](https://webpack.js.org/configuration/output/#outputpublicPath).
       * @default output.publicPath
       */
      publicPath?: string | ((resourcePath: string, context: string) => string);
      /**
       * If false the plugin will extract the CSS but will **not** emit the file
       * @default true
       */
      emit?: boolean;
      /**
       * By default, `mini-css-extract-plugin` generates JS modules that use the ES modules syntax.
       * There are some cases in which using ES modules is beneficial,
       * like in the case of module concatenation and tree shaking.
       * @default true
       */
      esModule?: boolean;
      modules?: {
        /**
         * Enables/disables ES modules named export for locals.
         *
         * The names of locals are converted to camelCase. It is not allowed to
         * use JavaScript reserved words in CSS class names. Options `esModule` and
         * `modules.namedExport` in css-loader and MiniCssExtractPlugin.loader
         * must be enabled.
         *
         * @default false
         */
        namedExport?: boolean;
      };
    }
  }
}

declare module 'fork-ts-checker-webpack-plugin/lib/ForkTsCheckerWebpackPlugin' {}

declare module 'postcss-import' {
  import { Plugin } from 'postcss';

  export default function postcssImport(): Plugin;
}

// @types/marked-terminal only covers v6 and is incompatible with
// marked-terminal v7 + marked v15. This declaration covers our usage.
declare module 'marked-terminal' {
  import type { MarkedExtension } from 'marked';

  export function markedTerminal(): MarkedExtension;
}
