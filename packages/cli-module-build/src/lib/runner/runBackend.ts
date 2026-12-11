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

import { FSWatcher, watch } from 'chokidar';
import type { ChildProcess } from 'node:child_process';
import { IpcServer, ServerDataStore } from '../ipc';
import debounce from 'lodash/debounce';
import { fileURLToPath } from 'node:url';
import { isAbsolute as isAbsolutePath } from 'node:path';
import { performance } from 'node:perf_hooks';
import { targetPaths } from '@backstage/cli-common';

import spawn from 'cross-spawn';
import { startEmbeddedDb } from './startEmbeddedDb';

const loaderArgs = [
  '--enable-source-maps',
  '--require',
  require.resolve('@backstage/cli-module-build/config/backendLifecycle.cjs'),
  '--require',
  require.resolve('@backstage/cli-node/config/nodeTransform.cjs'),
  // TODO: Support modules, although there's currently no way to load them since import() is transpiled to require()
];

export type RunBackendOptions = {
  /** The directory to run the backend process in, defaults to cwd */
  targetDir?: string;
  /** relative entry point path without extension, e.g. 'src/index' */
  entry: string;
  /** Whether to forward the --inspect flag to the node process */
  inspectEnabled?: boolean | string;
  /** Whether to forward the --inspect-brk flag to the node process */
  inspectBrkEnabled?: boolean | string;
  /** Additional modules to require via the --require flag to the node process */
  require?: string[];
  /** Additional modules to import via the --import flag to the node process */
  import?: string[];
  /** An external linked workspace to override module resolution towards */
  linkedWorkspace?: string;
  /** Config file paths from --config flags */
  configPaths?: string[];
  /** Cancels this backend when a containing repo start is interrupted. */
  signal?: AbortSignal;
};

function terminateBackendGroup(pid: number) {
  try {
    process.kill(-pid, 'SIGKILL');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ESRCH') {
      throw error;
    }
  }
}

function terminateBackend(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  if (process.platform === 'win32') {
    // The loader assigns itself to a kill-on-close Job before running user code.
    child.kill('SIGKILL');
  } else if (child.pid) {
    terminateBackendGroup(child.pid);
  }
}

function requestShutdown(child: ChildProcess, ready: boolean) {
  if (!ready || !child.connected) {
    terminateBackend(child);
    return;
  }
  child.send({ type: '@backstage/cli/channel/shutdown' }, error => {
    if (error) {
      terminateBackend(child);
    }
  });
}

export async function runBackend(options: RunBackendOptions) {
  const envEnv = process.env as { NODE_ENV: string };
  if (!envEnv.NODE_ENV) {
    envEnv.NODE_ENV = 'development';
  }

  // Set up the parent IPC server and bind the available services
  const server = new IpcServer();
  ServerDataStore.bind(server);

  const extraEnv: Record<string, string> = {};

  let exiting = false;
  let firstStart = true;
  let child: ChildProcess | undefined;
  let childReady = false;
  let childClosed: Promise<void> | undefined;
  let watcher: FSWatcher | undefined = undefined;
  let shutdownPromise: Promise<void> | undefined;
  let embeddedDb: Awaited<ReturnType<typeof startEmbeddedDb>>;
  let restart: ReturnType<typeof debounce> | undefined = undefined;
  let ignoreEnterUntil = Infinity;
  let previousInputEndedWithCR = false;
  const stdinListener = (data: Buffer) => {
    // Handle each Enter immediately, independently of the file-watcher debounce.
    const input = data.toString();
    if (!input) {
      return;
    }
    let presses = input.split(/\r\n|[\r\n]/).length - 1;
    if (previousInputEndedWithCR && input.startsWith('\n')) {
      presses -= 1;
    }
    previousInputEndedWithCR = input.endsWith('\r');
    for (let i = 0; i < presses && !exiting; i++) {
      if (shutdownPromise) {
        if (child) {
          terminateBackend(child);
        }
      } else if (performance.now() >= ignoreEnterUntil) {
        void restartBackend();
      }
    }
  };
  const startup = new AbortController();
  let resolveExitPromise: () => void;
  let rejectExitPromise: (error: unknown) => void;
  const exitPromise = new Promise<void>((resolve, reject) => {
    resolveExitPromise = resolve;
    rejectExitPromise = reject;
  });

  async function handleSignal(signal: NodeJS.Signals) {
    if (exiting && signal !== 'SIGINT') {
      return;
    }
    exiting = true;
    if (signal === 'SIGINT' || !embeddedDb) {
      startup.abort();
    }
    restart?.cancel();
    void watcher?.close();

    if (signal === 'SIGINT') {
      // Do not wait for plugin hooks, including a drain already in progress.
      if (child) {
        terminateBackend(child);
      }
    } else {
      if (
        child &&
        child.exitCode === null &&
        child.signalCode === null &&
        !shutdownPromise
      ) {
        requestShutdown(child, childReady);
      }
      await childClosed;
      await embeddedDb?.close();
    }
    resolveExitPromise();
  }

  const signalHandler = (signal: NodeJS.Signals) => {
    handleSignal(signal).catch(rejectExitPromise);
  };
  const interrupt = () => signalHandler('SIGINT');
  const terminate = () => signalHandler('SIGTERM');
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', terminate);
  options.signal?.addEventListener('abort', interrupt, { once: true });
  if (options.signal?.aborted) {
    interrupt();
  }
  const removeListeners = () => {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', terminate);
    options.signal?.removeEventListener('abort', interrupt);
    process.stdin.removeListener('data', stdinListener);
  };
  exitPromise.then(removeListeners, removeListeners);

  try {
    embeddedDb = await Promise.race([
      startEmbeddedDb({
        configPaths: options.configPaths,
        targetDir: options.targetDir,
        signal: startup.signal,
      }),
      exitPromise.then(() => undefined),
    ]);
  } catch (error) {
    if (!exiting) {
      throw error;
    }
  }
  if (exiting) {
    return () => exitPromise;
  }
  if (embeddedDb) {
    extraEnv.APP_CONFIG_backend_database = JSON.stringify(
      embeddedDb.configOverride,
    );
  }

  const watchedPaths = new Set<string>();

  async function restartBackend() {
    if (exiting) {
      return;
    }
    if (firstStart) {
      firstStart = false;
    } else {
      console.log();
      console.log('Change detected, restarting the development server...');
      console.log();
    }
    // If a re-trigger happens during an existing shutdown, we just ignore it
    if (shutdownPromise) {
      return;
    }

    if (child && child.exitCode === null && child.signalCode === null) {
      // We always wait for the existing process to exit, to make sure we don't get IPC conflicts
      shutdownPromise = new Promise(resolve => child!.once('exit', resolve));
      requestShutdown(child, childReady);
      await shutdownPromise;
      shutdownPromise = undefined;
    }

    // We've received a shutdown signal
    if (exiting) {
      return;
    }

    const optionArgs = new Array<string>();
    if (options.inspectEnabled) {
      const inspect =
        typeof options.inspectEnabled === 'string'
          ? `--inspect=${options.inspectEnabled}`
          : '--inspect';
      optionArgs.push(inspect);
    } else if (options.inspectBrkEnabled) {
      const inspect =
        typeof options.inspectBrkEnabled === 'string'
          ? `--inspect-brk=${options.inspectBrkEnabled}`
          : '--inspect-brk';
      optionArgs.push(inspect);
    }
    if (options.require) {
      for (const r of options.require) {
        optionArgs.push(`--require=${r}`);
      }
    }
    if (options.import) {
      for (const i of options.import) {
        optionArgs.push(`--import=${i}`);
      }
    }

    const userArgs = process.argv
      .slice(['node', 'backstage-cli', 'package', 'start'].length)
      .filter(arg => !optionArgs.includes(arg));

    childReady = false;
    child = spawn(
      process.execPath,
      [...loaderArgs, ...optionArgs, options.entry, ...userArgs],
      {
        stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
        cwd: options.targetDir,
        env: {
          ...process.env,
          ...extraEnv,
          BACKSTAGE_CLI_LINKED_WORKSPACE: options.linkedWorkspace,
          BACKSTAGE_CLI_CHANNEL: '1',
          ESBK_TSCONFIG_PATH: targetPaths.resolveRoot('tsconfig.json'),
        },
        serialization: 'advanced',
        detached: true,
      },
    );

    ignoreEnterUntil = performance.now() + 2_000;
    server.addChild(child);

    const startedChild = child;
    childClosed = new Promise(resolve => startedChild.once('close', resolve));
    if (process.platform !== 'win32' && startedChild.pid) {
      // Collect once on exit; later requests must not signal a potentially reused ID.
      const processGroup = startedChild.pid;
      startedChild.once('exit', () => {
        try {
          terminateBackendGroup(processGroup);
        } catch (error) {
          // macOS can return EPERM when the only remaining members are zombies.
          console.warn(
            `Failed to clean up backend process group ${processGroup}`,
            error,
          );
        }
      });
    }
    // This captures messages sent by @esbuild-kit/cjs-loader
    child.on('message', (data: { type?: string } | null) => {
      if (
        data?.type === '@backstage/cli/channel/ready' &&
        child === startedChild
      ) {
        childReady = true;
      }
      if (!watcher) {
        return;
      }
      if (typeof data === 'object' && data?.type === 'watch') {
        let path = (data as { path: string }).path;
        if (path.startsWith('file:')) {
          path = fileURLToPath(path);
        }

        if (isAbsolutePath(path) && !watchedPaths.has(path)) {
          watchedPaths.add(path);
          watcher.add(path);
        }
      }
    });
  }

  restart = debounce(restartBackend, 100);
  restart();

  watcher = watch(['./package.json'], {
    cwd: process.cwd(),
    ignoreInitial: true,
    ignorePermissionErrors: true,
  }).on('all', () => restart!());

  // Trigger a restart or escalate an ongoing shutdown on Enter.
  process.stdin.on('data', stdinListener);

  return () => exitPromise;
}
