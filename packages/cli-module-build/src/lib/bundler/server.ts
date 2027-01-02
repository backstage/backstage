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

import { AppConfig } from '@backstage/config';
import chalk from 'chalk';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';
import openBrowser from 'react-dev-utils/openBrowser';
import { lazyCompilationMiddleware, rspack } from '@rspack/core';
import { RspackDevServer } from '@rspack/dev-server';

import { targetPaths } from '@backstage/cli-common';

import { loadCliConfig } from '../config';
import { createConfig, resolveBaseUrl, resolveEndpoint } from './config';
import { createDetectedModulesEntryPoint } from './packageDetection';
import { resolveBundlingPaths, resolveOptionalBundlingPaths } from './paths';
import { translateLegacyProxyOptions } from './proxy';
import { ServeOptions } from './types';
import { createRuntimeSharedDependenciesEntryPoint } from './moduleFederation';
import { preparePublicSources, watchPublicSources } from './publicSources';

export async function serveBundle(options: ServeOptions) {
  const { signal } = options;
  signal?.throwIfAborted();
  const paths = resolveBundlingPaths(options);
  const targetPkg = await fs.readJson(paths.targetPackageJson);

  if (options.verifyVersions) {
    if (
      targetPkg.dependencies?.['react-router']?.includes('beta') ||
      targetPkg.dependencies?.['react-router-dom']?.includes('beta')
    ) {
      // eslint-disable-next-line no-console
      console.warn(
        chalk.yellow(`
DEPRECATION WARNING: React Router Beta is deprecated and support for it will be removed in a future release.
                     Please migrate to use React Router v6 stable.
                     See https://backstage.io/docs/tutorials/react-router-stable-migration
`),
      );
    }
  }

  checkReactVersion();

  const { name } = await fs.readJson(
    resolvePath(options.targetDir ?? targetPaths.dir, 'package.json'),
  );

  let devServer: RspackDevServer | undefined = undefined;

  let latestFrontendAppConfigs: AppConfig[] = [];

  /** Triggers a full reload of all clients */
  const triggerReload = () => {
    if (devServer) {
      devServer.invalidate();

      // For the Rspack server it's not enough to invalidate, we also need to
      // tell the browser to reload, which we do with a 'static-changed' message
      if (!process.env.LEGACY_WEBPACK_BUILD) {
        devServer.sendMessage(
          devServer.webSocketServer?.clients ?? [],
          'static-changed',
        );
      }
    }
  };

  const cliConfig = await loadCliConfig({
    args: options.configPaths,
    targetDir: options.targetDir,
    fromPackage: name,
    withFilteredKeys: true,
    watch(appConfigs) {
      latestFrontendAppConfigs = appConfigs;

      triggerReload();
    },
  });
  latestFrontendAppConfigs = cliConfig.frontendAppConfigs;

  const appBaseUrl = cliConfig.frontendConfig.getOptionalString('app.baseUrl');
  const backendBaseUrl =
    cliConfig.frontendConfig.getOptionalString('backend.baseUrl');
  if (appBaseUrl && appBaseUrl === backendBaseUrl) {
    console.log(
      chalk.yellow(
        `⚠️   Conflict between app baseUrl and backend baseUrl:

    app.baseUrl:     ${appBaseUrl}
    backend.baseUrl: ${backendBaseUrl}

    Must have unique hostname and/or ports.

    This can be resolved by changing app.baseUrl and backend.baseUrl to point to their respective local development ports.
`,
      ),
    );
  }

  const { frontendConfig, fullConfig } = cliConfig;
  const url = resolveBaseUrl(frontendConfig, options.moduleFederationRemote);
  const { host, port } = resolveEndpoint(
    frontendConfig,
    options.moduleFederationRemote,
  );

  signal?.throwIfAborted();
  const detectedModulesEntryPoint = await createDetectedModulesEntryPoint({
    config: fullConfig,
    targetPath: paths.targetPath,
    watch() {
      triggerReload();
    },
  });

  const moduleFederationSharedDependenciesEntryPoint =
    await createRuntimeSharedDependenciesEntryPoint({
      targetPath: paths.targetPath,
      watch() {
        triggerReload();
      },
    });

  const webpack = process.env.LEGACY_WEBPACK_BUILD
    ? (require('webpack') as typeof import('webpack'))
    : undefined;

  const commonConfigOptions = {
    ...options,
    checksEnabled: options.checksEnabled,
    isDev: true,
    baseUrl: url,
    frontendConfig,
    webpack,
    getFrontendAppConfigs: () => {
      return latestFrontendAppConfigs;
    },
  };

  // The dev server serves the public sources from here as static files
  const publicSourcesOutputPath = resolvePath(
    paths.targetPath,
    'node_modules/.cache/backstage-cli/public-sources',
  );

  // Module federation remotes have no index template of their own
  const publicSources = options.moduleFederationRemote
    ? undefined
    : await preparePublicSources(paths, {
        isDev: true,
        webpack,
        publicPath: url.pathname.replace(/\/$/, ''),
        outputPath: publicSourcesOutputPath,
      });

  const config = await createConfig(paths, {
    ...commonConfigOptions,
    additionalEntryPoints: [...moduleFederationSharedDependenciesEntryPoint],
    deferredEntryPoints: [...detectedModulesEntryPoint],
    moduleFederationRemote: options.moduleFederationRemote,
    publicSources: publicSources?.registry,
  });

  const bundler = (webpack ?? rspack) as typeof rspack;
  const DevServer: typeof RspackDevServer = webpack
    ? require('webpack-dev-server')
    : RspackDevServer;

  if (webpack) {
    console.log(chalk.yellow(`⚠️  WARNING: Using legacy WebPack dev server.`));
  }

  const publicPaths = await resolveOptionalBundlingPaths({
    entry: 'src/index-public-experimental',
    dist: 'dist/public',
  });
  if (publicPaths) {
    console.log(
      chalk.yellow(
        `⚠️  WARNING: The app /public entry point is an experimental feature that may receive immediate breaking changes.`,
      ),
    );
  }
  const configs = [config];
  if (publicPaths) {
    configs.push(
      await createConfig(publicPaths, {
        ...commonConfigOptions,
        publicSources: publicSources?.registry,
      }),
    );
  }
  signal?.throwIfAborted();
  const compiler = configs.length > 1 ? bundler(configs) : bundler(config);

  // Built before the dev server starts, so that the index template can
  // refer to their output from the first render
  const publicSourcesWatcher = publicSources?.config
    ? await watchPublicSources(publicSources.config, {
        webpack,
        // The app compilation doesn't change, so the browser has to be told
        // to reload in both the Rspack and the legacy Webpack mode
        onRebuild: () => {
          devServer?.sendMessage(
            devServer.webSocketServer?.clients ?? [],
            'static-changed',
          );
        },
      })
    : undefined;

  const staticDirectories = [
    ...(paths.targetPublic
      ? [
          {
            publicPath: config.output?.publicPath as string,
            directory: paths.targetPublic,
          },
        ]
      : []),
    ...(publicSourcesWatcher
      ? [
          {
            publicPath: config.output?.publicPath as string,
            directory: publicSourcesOutputPath,
            watch: false,
          },
        ]
      : []),
  ];

  let stopping: Promise<void> | undefined;
  const stop = () => {
    publicSourcesWatcher?.close();
    return (stopping ??= devServer!.stop());
  };
  const stopIfListening = () => {
    if (devServer?.server?.listening) {
      // The waiter below also observes stop failures.
      stop().catch(() => {});
    }
  };

  signal?.addEventListener('abort', stopIfListening, { once: true });
  try {
    devServer = new DevServer(
      {
        setupExitSignals: !options.signal,
        hot: !process.env.CI,
        devMiddleware: {
          publicPath: config.output?.publicPath as string,
          stats: 'errors-warnings',
        },
        static: staticDirectories.length ? staticDirectories : undefined,
        historyApiFallback: options.moduleFederationRemote
          ? false
          : {
              // Paths with dots should still use the history fallback.
              // See https://github.com/facebookincubator/create-react-app/issues/387.
              disableDotRule: true,

              // The index needs to be rewritten relative to the new public path, including subroutes.
              index: `${config.output?.publicPath}index.html`,
            },
        // Without a certificate and key, the dev server generates a self-signed
        // certificate with `selfsigned`, an optional peer dependency of
        // @rspack/dev-server, which is why it's a direct dependency.
        server:
          url.protocol === 'https:'
            ? {
                type: 'https',
                options: {
                  cert: fullConfig.getOptionalString(
                    'app.https.certificate.cert',
                  ),
                  key: fullConfig.getOptionalString(
                    'app.https.certificate.key',
                  ),
                },
              }
            : {},
        host,
        port,
        // Without this middleware the `lazyCompilation` option does nothing. It
        // goes right before the dev middleware: after the host header checks,
        // and before the proxy entries, which could otherwise forward its
        // trigger requests.
        setupMiddlewares: (middlewares, server) => {
          signal?.throwIfAborted();
          if (signal) {
            server.server?.once('listening', () => {
              if (signal.aborted) setImmediate(stopIfListening);
            });
          }
          if (webpack || !config.lazyCompilation) {
            return middlewares;
          }
          const devMiddlewareIndex = middlewares.findIndex(
            middleware =>
              typeof middleware === 'object' &&
              middleware.name === '@rspack/dev-middleware',
          );
          if (devMiddlewareIndex === -1) {
            throw new Error(
              'Failed to set up lazy compilation, as the dev server has no @rspack/dev-middleware middleware to add it before. Unset EXPERIMENTAL_LAZY_COMPILATION to start without lazy compilation.',
            );
          }
          return [
            ...middlewares.slice(0, devMiddlewareIndex),
            lazyCompilationMiddleware(compiler),
            ...middlewares.slice(devMiddlewareIndex),
          ];
        },
        // The legacy WebPack dev server runs the `http-proxy-middleware` major
        // that accepts the old option names, so it needs no translation.
        proxy: webpack
          ? targetPkg.proxy
          : translateLegacyProxyOptions(targetPkg.proxy),
        // When the dev server is behind a proxy, the host and public hostname differ
        allowedHosts: [url.hostname],
        client: {
          webSocketURL: { hostname: host, port },
        },
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers':
            'X-Requested-With, content-type, Authorization',
        },
      },
      compiler,
    );
    await devServer.start();
  } catch (error) {
    signal?.removeEventListener('abort', stopIfListening);
    if (signal?.aborted && devServer) {
      await stop();
      await new Promise<void>((resolve, reject) =>
        compiler.close(err => (err ? reject(err) : resolve())),
      );
    } else {
      // Nothing else gets a handle to stop the watcher when startup fails
      publicSourcesWatcher?.close();
    }
    throw error;
  }

  if (!options.skipOpenBrowser && !signal?.aborted) {
    openBrowser(url.href);
  }

  const waitForExit = async () => {
    if (signal) {
      if (!signal.aborted) {
        await new Promise<void>(resolve =>
          signal.addEventListener('abort', () => resolve(), { once: true }),
        );
      }
      return stop();
    }

    for (const event of ['SIGINT', 'SIGTERM'] as const) {
      process.on(event, () => {
        publicSourcesWatcher?.close();
        devServer?.stop();
        process.exit();
      });
    }

    // Block indefinitely and wait for the interrupt signal
    return new Promise(() => {});
  };

  return waitForExit;
}

function checkReactVersion() {
  try {
    // Make sure we're looking at the root of the target repo
    const reactPkgPath = require.resolve('react/package.json', {
      paths: [targetPaths.workspaceRootDir],
    });
    const reactPkg = require(reactPkgPath);
    if (reactPkg.version.startsWith('16.')) {
      console.log(
        chalk.yellow(
          `
⚠️                                                                           ⚠️
⚠️ You are using React version 16, which is deprecated for use in Backstage. ⚠️
⚠️ Please upgrade to React 17 by updating your packages/app dependencies.    ⚠️
⚠️                                                                           ⚠️
`,
        ),
      );
    }
  } catch {
    /* ignored */
  }
}
