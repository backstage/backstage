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

// Loaded only for CLI-managed development backends, before application preloads.
// IPC shutdown requests run application shutdown hooks.
// fork() inherits execArgv, but only the backend should install these handlers.
const preloadIndex = process.execArgv.findIndex(
  (arg, i, args) => arg === '--require' && args[i + 1] === __filename,
);
if (preloadIndex !== -1) {
  process.execArgv.splice(preloadIndex, 2);
}

const interrupt = () => {
  if (process.platform !== 'win32') {
    try {
      process.kill(-process.pid, 'SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH') {
        console.error('Failed to terminate the backend process group', error);
      }
    }
  }
  process.exit(130);
};
const immediateInterrupt = !process.env.BACKSTAGE_CLI_GRACEFUL_INTERRUPT;
if (immediateInterrupt) {
  process.on('SIGINT', interrupt);
}
process.once('disconnect', interrupt);
function shutdown(message) {
  if (message?.type === '@backstage/cli/channel/shutdown') {
    // Release our IPC listeners, leaving application-owned IPC requests referenced.
    process.removeListener('message', shutdown);
    process.removeListener('disconnect', interrupt);
    if (process.connected) {
      // A stalled hook still needs to notice if its parent disappears.
      setInterval(() => {
        if (!process.connected) interrupt();
      }, 1000).unref();
    }
    // The Windows console also delivers Ctrl-C directly to an attached backend.
    const terminalInterrupt = message.signal === 'terminal-interrupt';
    if (terminalInterrupt && process.platform === 'win32') return;
    const signal =
      terminalInterrupt ||
      message.signal === 'SIGINT' ||
      process.platform === 'win32'
        ? 'SIGINT'
        : 'SIGTERM';
    // Windows restarts use SIGINT without invoking the CLI's immediate exit.
    if (signal === 'SIGINT' && immediateInterrupt) {
      process.removeListener('SIGINT', interrupt);
    }
    try {
      if (!process.emit(signal, signal)) {
        process.exit(0);
      }
    } finally {
      if (signal === 'SIGINT' && immediateInterrupt) {
        process.prependListener('SIGINT', interrupt);
      }
    }
  }
}
process.on('message', shutdown);
