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

/**
 * Waits for fn() to be true
 * Checks every 100ms
 * .cancel() is available
 * @returns Promise of resolution
 */
export function waitFor(fn: () => boolean, maxSeconds: number = 120) {
  let count = 0;
  return new Promise<void>((resolve, reject) => {
    const handle = setInterval(() => {
      if (count++ > maxSeconds * 10) {
        clearInterval(handle);
        reject(new Error('Timed out while waiting for condition'));
        return;
      }
      if (fn()) {
        clearInterval(handle);
        resolve();
        return;
      }
    }, 100);
  });
}

export function print(msg: string) {
  return process.stdout.write(`${msg}\n`);
}

// taskkill reports children that exited before it could terminate them, and
// refuses to terminate those that are just exiting, for one of two reasons.
// Returns the PIDs of the latter, or undefined if there is any other diagnostic,
// since that is a real failure.
export function findExitingChildren(stderr: string): number[] | undefined {
  const exiting = new Array<number>();
  for (const report of stderr.trim().split(/(?=ERROR: )/)) {
    const match = report
      .trim()
      .match(
        /^ERROR: The process with PID (\d+) \(child process of PID \d+\) could not be terminated\.\s+Reason: (There is no running instance of the task|Access is denied|The operation attempted is not supported)\.$/,
      );
    if (!match) {
      return undefined;
    }
    if (match[2] !== 'There is no running instance of the task') {
      exiting.push(Number(match[1]));
    }
  }
  return exiting;
}

export function isRunning(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== 'ESRCH';
  }
}

// A new release can take a few minutes to show up in full in the npm registry.
// Until then, Yarn finds no candidates for a package that is released together
// with another one, or gets a 404 for the tarball of a version. pnpm fails in
// the same two cases, with different errors for a tarball in pnpm 11 and 12.
export function isIncompleteRelease(output: string) {
  return (
    /YN0082.*No candidates found/.test(output) ||
    (/YN0035.*Response Code.*404/.test(output) &&
      /YN0035.*Request URL.*\.tgz/.test(output)) ||
    /ERR_PNPM_NO_MATCHING_VERSION/.test(output) ||
    /ERR_PNPM_FETCH_404.*\.tgz/.test(output) ||
    /Tarball server returned HTTP 404/.test(output)
  );
}
