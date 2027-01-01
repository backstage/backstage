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

import {
  RuleSetRule,
  RspackPluginInstance,
  CssExtractRspackPlugin,
  WebpackPluginInstance,
} from '@rspack/core';
import { STATIC_ASSET_HASH_LENGTH } from './staticAssetHash';
import cssSyntaxLoader from './cssSyntaxLoader';

type Transforms = {
  loaders: RuleSetRule[];
  plugins: Array<RspackPluginInstance | WebpackPluginInstance>;
};

type TransformOptions = {
  isDev: boolean;
  isBackend?: boolean;
  webpack?: typeof import('webpack').webpack;
};

export const transforms = (options: TransformOptions): Transforms => {
  const { isDev, isBackend, webpack } = options;

  // Only the legacy WebPack build uses the CSS loaders. Rspack parses CSS
  // itself, and emits the stylesheets of production builds.
  const CssExtractPlugin = webpack
    ? (require('mini-css-extract-plugin') as unknown as typeof CssExtractRspackPlugin)
    : undefined;

  // In the legacy WebPack build, this ensures that styles inserted from the
  // style-loader and any async style chunks are always given lower priority
  // than JSS styles. Rspack's built-in CSS support doesn't use it.
  // Note that this function is stringified and executed in the browser
  // after transpilation, so stick to simple syntax
  function insertBeforeJssStyles(element: any) {
    const head = document.head;
    // This makes sure that any style elements we insert get put before the
    // dynamic styles from JSS, such as the ones from `makeStyles()`.
    // TODO(Rugvip): This will likely break in material-ui v5, keep an eye on it.
    const firstJssNode = head.querySelector('style[data-jss]');
    if (!firstJssNode) {
      head.appendChild(element);
    } else {
      head.insertBefore(element, firstJssNode);
    }
  }

  const loaders = [
    {
      test: /\.(tsx?)$/,
      exclude: /node_modules/,
      use: [
        {
          loader: webpack
            ? require.resolve('swc-loader')
            : 'builtin:swc-loader',
          options: {
            jsc: {
              target: 'es2024',
              externalHelpers: !isBackend,
              parser: {
                syntax: 'typescript',
                tsx: !isBackend,
                dynamicImport: true,
              },
              transform: {
                react: isBackend
                  ? undefined
                  : {
                      runtime: 'automatic',
                      refresh: isDev,
                    },
              },
            },
          },
        },
      ],
    },
    {
      test: /\.(jsx?|mjs|cjs)$/,
      exclude: /node_modules/,
      use: [
        {
          loader: webpack
            ? require.resolve('swc-loader')
            : 'builtin:swc-loader',
          options: {
            jsc: {
              target: 'es2024',
              externalHelpers: !isBackend,
              parser: {
                syntax: 'ecmascript',
                jsx: !isBackend,
                dynamicImport: true,
              },
              transform: {
                react: isBackend
                  ? undefined
                  : {
                      runtime: 'automatic',
                      refresh: isDev,
                    },
              },
            },
          },
        },
      ],
    },
    {
      test: /\.(js|mjs|cjs)$/,
      resolve: {
        fullySpecified: false,
      },
    },
    {
      test: [
        /\.bmp$/,
        /\.gif$/,
        /\.jpe?g$/,
        /\.png$/,
        /\.frag$/,
        /\.vert$/,
        { and: [/\.svg$/, { not: [/\.icon\.svg$/] }] },
        /\.xml$/,
        /\.ico$/,
        /\.webp$/,
      ],
      type: 'asset/resource',
      generator: {
        filename: `static/[name].[hash:${STATIC_ASSET_HASH_LENGTH}][ext]`,
      },
    },
    {
      test: /\.(eot|woff|woff2|ttf)$/i,
      type: 'asset/resource',
      generator: {
        filename: `static/[name].[hash:${STATIC_ASSET_HASH_LENGTH}][ext][query]`,
      },
    },
    {
      test: /\.ya?ml$/,
      use: require.resolve('yml-loader'),
    },
    {
      include: /\.(md)$/,
      type: 'asset/resource',
      generator: {
        filename: `static/[name].[hash:${STATIC_ASSET_HASH_LENGTH}][ext][query]`,
      },
    },
    CssExtractPlugin
      ? {
          test: /\.css$/i,
          use: [
            isDev
              ? {
                  loader: require.resolve('style-loader'),
                  options: {
                    insert: insertBeforeJssStyles,
                  },
                }
              : CssExtractPlugin.loader,
            {
              loader: require.resolve('css-loader'),
              options: {
                sourceMap: true,
                // Keeps the css-loader 6 defaults: only `*.module.css` files
                // are CSS modules, with a default export that keeps the class
                // names as written.
                modules: {
                  auto: true,
                  namedExport: false,
                  exportLocalsConvention: 'as-is',
                },
              },
            },
          ],
        }
      : {
          test: /\.css$/i,
          // Only `*.module.css` files are CSS modules
          type: 'css/auto',
          use: [{ loader: cssSyntaxLoader.path }],
          parser: {
            // Keeps the default export of CSS modules, as in
            // `import styles from './styles.module.css'`
            namedExports: false,
            // Development builds inject styles from JavaScript, while
            // production builds emit separate stylesheets
            exportType: isDev ? 'style' : 'link',
            // Only rename class names, IDs and keyframes in CSS modules, like
            // css-loader. This keeps for example custom properties global, so
            // that they can be set from outside the module.
            dashedIdents: false,
            customIdents: false,
            container: false,
            grid: false,
            function: false,
          },
          generator: {
            // Exports the class names as written, in a plain object like
            // css-loader, instead of a read-only module namespace object
            exportsConvention: 'as-is',
            esModule: false,
            // Resolves `url()` in styles injected in development against the
            // public path at runtime, like css-loader. Module federation
            // remotes need this, as their public path is `auto`.
            runtimePublicPath: true,
          },
        },
  ];

  const plugins = new Array<RspackPluginInstance | WebpackPluginInstance>();

  if (!isDev && CssExtractPlugin) {
    plugins.push(
      new CssExtractPlugin({
        filename: `static/[name].[contenthash:${STATIC_ASSET_HASH_LENGTH}].css`,
        chunkFilename: `static/[name].[id].[contenthash:${STATIC_ASSET_HASH_LENGTH}].css`,
        insert: insertBeforeJssStyles, // Only applies to async chunks
      }),
    );
  }

  return { loaders, plugins };
};
