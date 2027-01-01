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

import { findOwnPaths } from '@backstage/cli-common';
import { defaultRemoteSharedDependencies } from '@backstage/module-federation-common';
import {
  CssExtractRspackPlugin,
  DefinePlugin,
  ProvidePlugin,
  rspack,
  type Stats,
} from '@rspack/core';
import nodeStdlibBrowser from 'node-stdlib-browser';
import { dirname } from 'node:path';
import { gzipSync } from 'node:zlib';

import { attributeBytes } from './attributeBytes';

export async function analyzeEntry(
  path: string,
  packageName: string,
  budget?: number,
) {
  // A synthetic default-only export lets Rspack tree-shake unrelated named exports.
  const source = `export { default } from ${JSON.stringify(path)};`;
  const entry = `data:text/javascript,${encodeURIComponent(source)}`;
  const compiler = rspack({
    mode: 'production',
    target: 'web',
    context: dirname(path),
    entry,
    devtool: budget === undefined ? false : 'hidden-source-map',
    cache: false,
    output: {
      module: true,
      library: { type: 'module' },
      publicPath: '',
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    },
    optimization: { splitChunks: false },
    performance: { hints: false },
    // MUI and Emotion have local fallbacks. Only omit host-provided imports.
    externalsType: 'module',
    externals: Object.entries(defaultRemoteSharedDependencies())
      .filter(([, options]) => options.import === false)
      .map(([name]) => name),
    resolve: {
      extensions: ['.ts', '.tsx', '.mjs', '.js', '.jsx', '.json', '.wasm'],
      fallback: {
        ...nodeStdlibBrowser,
        module: false,
        dgram: false,
        dns: false,
        http2: false,
        path: false,
        http: false,
        https: false,
        fs: false,
        net: false,
        tls: false,
        child_process: false,
        util: require.resolve('util/'),
      },
    },
    module: {
      parser: {
        javascript: {
          exportsPresence: 'auto',
          requireAlias: true,
        },
      },
      rules: [
        {
          test: /\.[cm]?[jt]sx?$/,
          enforce: 'post',
          /* eslint-disable-next-line no-restricted-syntax */
          loader: findOwnPaths(__dirname).resolve(
            'loaders/ignoreDynamicImports.cjs',
          ),
        },
        {
          test: /\.[jt]sx?$/,
          exclude: /node_modules/,
          use: {
            loader: 'builtin:swc-loader',
            options: {
              jsc: {
                target: 'es2024',
                parser: { syntax: 'typescript', tsx: true },
                transform: { react: { runtime: 'automatic' } },
              },
            },
          },
        },
        { test: /\.[cm]?js$/, resolve: { fullySpecified: false } },
        {
          test: /\.(bmp|gif|jpe?g|png|svg|webp|ico|xml|frag|vert|woff2?|ttf|eot|md)$/i,
          type: 'asset/resource',
        },
        {
          test: /\.css$/i,
          use: [
            CssExtractRspackPlugin.loader,
            {
              loader: require.resolve('css-loader'),
              options: {
                modules: {
                  auto: true,
                  namedExport: false,
                  exportLocalsConvention: 'as-is',
                },
              },
            },
          ],
        },
        { test: /\.ya?ml$/, use: require.resolve('yml-loader') },
      ],
    },
    plugins: [
      new CssExtractRspackPlugin(),
      new ProvidePlugin({
        process: require.resolve('process/browser'),
        Buffer: ['buffer', 'Buffer'],
      }),
      new DefinePlugin({
        'process.env.APP_CONFIG': '[]',
        'process.env.BUILD_INFO': '{}',
        'process.env.HAS_REACT_DOM_CLIENT': 'true',
      }),
    ],
  });

  compiler.hooks.shouldEmit.tap('PluginAnalyzer', () => false);
  try {
    const stats = await new Promise<Stats>((resolve, reject) => {
      compiler.run((error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Missing Rspack stats'));
        } else {
          resolve(result);
        }
      });
    });
    if (stats.hasErrors()) {
      throw new Error(
        stats.toString({ all: false, errors: true, moduleTrace: true }),
      );
    }
    let rawBytes = 0;
    let gzipBytes = 0;
    const assets = stats.compilation.getAssets();
    const output = assets.filter(asset => !asset.name.endsWith('.map'));
    for (const asset of output) {
      const content = asset.source.buffer();
      rawBytes += content.length;
      gzipBytes += gzipSync(content).length;
    }
    const breakdown =
      budget !== undefined && gzipBytes > budget
        ? attributeBytes(output, stats.compilation, path, packageName, rawBytes)
        : undefined;
    return { rawBytes, gzipBytes, breakdown };
  } finally {
    await new Promise<void>((resolve, reject) => {
      compiler.close(error => (error ? reject(error) : resolve()));
    });
  }
}
