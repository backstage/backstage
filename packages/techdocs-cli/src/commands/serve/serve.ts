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

import { OptionValues } from 'commander';
import path from 'node:path';
import openBrowser from 'react-dev-utils/openBrowser';
import { findOwnPaths, RunOnOutput, SignalError } from '@backstage/cli-common';
import HTTPServer from '../../lib/httpServer';
import { runEngineServer } from '../../lib/server';
import { createLogger } from '../../lib/utility';
import { getMkdocsYml } from '@backstage/plugin-techdocs-node';
import fs from 'fs-extra';
import { checkIfDockerIsOperational, resolveDeprecatedOption } from './utils';
import { getEngineConfig } from '../../lib/engines';
import { resolveEngine } from '../../lib/catalogEntity';
import { prepareServeConfig } from '../../lib/prepareServeConfig';

function findPreviewBundlePath(): string {
  try {
    return path.join(
      path.dirname(require.resolve('techdocs-cli-embedded-app/package.json')),
      'dist',
    );
  } catch {
    // If the techdocs-cli-embedded-app package is not available it means we're
    // running a published package. For published packages the preview bundle is
    // copied to dist/embedded-app be the prepack script.
    //
    // This can be tested by running `yarn pack` and extracting the resulting tarball into a directory.
    // Within the extracted directory, run `npm install --only=prod`.
    // Once that's done you can test the CLI in any directory using `node <tmp-dir>/package <command>`.
    /* eslint-disable-next-line no-restricted-syntax */
    return findOwnPaths(__dirname).resolve('dist/embedded-app');
  }
}

function getPreviewAppPath(opts: OptionValues): string {
  return opts.previewAppBundlePath ?? findPreviewBundlePath();
}

export default async function serve(opts: OptionValues) {
  const logger = createLogger({ verbose: opts.verbose });

  const { engine, source: engineSource } = await resolveEngine(
    process.cwd(),
    opts.engine,
    logger,
  );
  const engineConfig = getEngineConfig(engine, engineSource);

  // Determine if we want to run in local dev mode or not
  // This will run the backstage http server on a different port and only used
  // for proxying mkdocs to the backstage app running locally (e.g. with webpack-dev-server)
  const isDevMode = Object.keys(process.env).includes('TECHDOCS_CLI_DEV_MODE')
    ? true
    : false;

  const backstageBackendPort = 7007;

  const enginePort =
    resolveDeprecatedOption(logger, {
      value: opts.enginePort,
      flag: '--engine-port',
      deprecatedValue: opts.mkdocsPort,
      deprecatedFlag: '--mkdocs-port',
    }) ?? '8000';
  for (const flag of ['Clean', 'Dirtyreload', 'Strict']) {
    if (opts[`mkdocsParameter${flag}`]) {
      logger.warn(
        `--mkdocs-parameter-${flag.toLowerCase()} is deprecated and will be removed in a future release. Use --parameter-${flag.toLowerCase()} instead.`,
      );
    }
  }

  const engineDockerAddr = `http://0.0.0.0:${enginePort}`;
  const engineLocalAddr = `http://127.0.0.1:${enginePort}`;
  const engineExpectedDevAddr = opts.docker
    ? engineDockerAddr
    : engineLocalAddr;

  const configFileName = resolveDeprecatedOption(logger, {
    value: opts.configFileName,
    flag: '--config-file-name',
    deprecatedValue: opts.mkdocsConfigFileName,
    deprecatedFlag: '--mkdocs-config-file-name',
  });
  const siteName = opts.siteName;

  const { path: mkdocsYmlPath, configIsTemporary } = await getMkdocsYml('./', {
    name: siteName,
    mkdocsConfigFileName: configFileName,
  });

  const serveConfigPath = await prepareServeConfig(
    engineConfig,
    mkdocsYmlPath,
    logger,
  );

  // Validate that Docker is up and running
  if (opts.docker) {
    const isDockerOperational = await checkIfDockerIsOperational(logger);
    if (!isDockerOperational) {
      return;
    }
  }

  let docsServerHasStarted = false;
  const docsLogFunc: RunOnOutput = data => {
    const logLines = data.toString().split('\n');
    const logPrefix = opts.docker ? `[docker/${engine}]` : `[${engine}]`;
    logLines.forEach(line => {
      if (line === '') {
        return;
      }

      logger.verbose(`${logPrefix} ${line}`);

      if (!docsServerHasStarted && engineConfig.startupLogPattern.test(line)) {
        docsServerHasStarted = true;
      }
    });
  };
  logger.info(`Starting ${engine} server.`);
  const docsChildProcess = runEngineServer({
    port: enginePort,
    dockerImage: opts.dockerImage ?? engineConfig.defaultImage,
    dockerEntrypoint: opts.dockerEntrypoint,
    dockerOptions: opts.dockerOption,
    useDocker: opts.docker,
    onStdout: docsLogFunc,
    onStderr: docsLogFunc,
    engineBinary: engineConfig.binary,
    engineServeArgs: engineConfig.serveArgs(enginePort, {
      configFile: serveConfigPath,
      clean: opts.parameterClean || opts.mkdocsParameterClean,
      dirtyReload: opts.parameterDirtyreload || opts.mkdocsParameterDirtyreload,
      strict: opts.parameterStrict || opts.mkdocsParameterStrict,
      useDocker: opts.docker,
    }),
  });

  for (let attempt = 0; attempt < 30; attempt++) {
    await new Promise(r => setTimeout(r, 3000));
    if (docsServerHasStarted) {
      break;
    }
    logger.info(`Waiting for ${engine} server to start...`);
  }

  if (!docsServerHasStarted) {
    logger.error(
      `${engine} server did not start. Exiting. Try re-running command with -v option for more details.`,
    );
  }

  const port = isDevMode ? backstageBackendPort : opts.previewAppPort;
  const previewAppPath = getPreviewAppPath(opts);
  const httpServer = new HTTPServer(
    previewAppPath,
    port,
    engineExpectedDevAddr,
    opts.verbose,
    engineConfig,
  );

  httpServer
    .serve()
    .catch(err => {
      logger.error('Failed to start HTTP server', err);
      docsChildProcess.kill();
      process.exit(1);
    })
    .then(() => {
      openBrowser(`http://localhost:${port}/docs/default/component/local/`);
      logger.info(
        `Serving docs in Backstage at http://localhost:${port}/docs/default/component/local/\nOpening browser.`,
      );
    });

  try {
    await docsChildProcess.waitForExit();
  } catch (error) {
    // The dev server was stopped with a signal, such as Ctrl+C or a CI
    // teardown killing the process group, which is not a failure. The
    // temporary config is still cleaned up below.
    if (!(error instanceof SignalError)) {
      throw error;
    }
  }

  if (configIsTemporary) {
    process.on('exit', async () => {
      fs.rmSync(mkdocsYmlPath, {});
    });
  }
}
