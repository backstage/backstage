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
  findExitingChildren,
  isIncompleteRelease,
  isRunning,
  waitFor,
} from './helpers';

describe('waitFor', () => {
  it('should wait for true', async () => {
    const fn = jest.fn().mockReturnValue(true);
    await waitFor(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should time out and stop checking', async () => {
    const clearInterval = jest.spyOn(global, 'clearInterval');
    const fn = jest.fn().mockReturnValue(false);
    await expect(waitFor(fn, 1)).rejects.toThrow(
      'Timed out while waiting for condition',
    );
    expect(fn).toHaveBeenCalled();
    expect(clearInterval).toHaveBeenCalledTimes(1);
    clearInterval.mockRestore();
  });
});

describe('findExitingChildren', () => {
  it('returns the children that taskkill could not terminate', () => {
    const exited =
      'ERROR: The process with PID 1124 (child process of PID 5764) could not be terminated.\r\n' +
      'Reason: There is no running instance of the task.\r\n';
    const denied = exited
      .replace('1124', '3024')
      .replace(
        'There is no running instance of the task.',
        'Access is denied.',
      );
    const unsupported = denied
      .replace('3024', '2308')
      .replace(
        'Access is denied.',
        'The operation attempted is not supported.',
      );
    expect(findExitingChildren(exited + exited)).toEqual([]);
    expect(findExitingChildren(exited + denied + exited)).toEqual([3024]);
    expect(findExitingChildren(exited + unsupported)).toEqual([2308]);
    expect(findExitingChildren(`${exited}Unexpected diagnostic`)).toBe(
      undefined,
    );
    expect(findExitingChildren('')).toBe(undefined);
  });
});

describe('isRunning', () => {
  it('checks whether a process exists', () => {
    expect(isRunning(process.pid)).toBe(true);
    expect(isRunning(2 ** 30)).toBe(false);
  });
});

describe('isIncompleteRelease', () => {
  it('recognizes versions that are missing from the registry', () => {
    const notFound =
      '\x1B[91m➤\x1B[39m YN0035: │ foo@npm:1.0.0: The remote server failed to provide the requested resource\n' +
      '\x1B[91m➤\x1B[39m YN0035:   \x1B[38;5;111mResponse Code\x1B[39m: \x1B[38;5;220m404\x1B[39m (Not Found)\n' +
      '\x1B[91m➤\x1B[39m YN0035:   \x1B[38;5;111mRequest URL\x1B[39m: \x1B[38;5;170mhttps://registry.yarnpkg.com/foo/-/foo-1.0.0.tgz\x1B[39m\n';
    expect(isIncompleteRelease(notFound)).toBe(true);
    expect(isIncompleteRelease(notFound.replace('404', '401'))).toBe(false);
    expect(isIncompleteRelease(notFound.replace('/-/foo-1.0.0.tgz', ''))).toBe(
      false,
    );
    expect(
      isIncompleteRelease(
        '\x1B[91m➤\x1B[39m YN0082: │ foo@npm:^1.0.0: No candidates found\n',
      ),
    ).toBe(true);
    expect(isIncompleteRelease('➤ YN0000: · Failed with errors')).toBe(false);

    for (const pnpmOutput of [
      '[ERR_PNPM_NO_MATCHING_VERSION] No matching version found for foo@1.0.0 while fetching it from https://registry.npmjs.org/',
      '[ERR_PNPM_FETCH_404] GET https://registry.npmjs.org/foo/-/foo-1.0.0.tgz: Not Found - 404',
      'Error: ERR_PNPM_TARBALL_HTTP_STATUS\n\n  × installing dependencies\n  ╰─▶ Tarball server returned HTTP 404 for https://registry.npmjs.org/foo/-/foo-\n      1.0.0.tgz\n',
    ]) {
      expect(isIncompleteRelease(pnpmOutput)).toBe(true);
    }
    expect(
      isIncompleteRelease(
        '[ERR_PNPM_FETCH_404] GET https://registry.npmjs.org/foo: Not Found - 404',
      ),
    ).toBe(false);
    expect(isIncompleteRelease('[ERR_PNPM_IGNORED_BUILDS] foo@1.0.0')).toBe(
      false,
    );
  });
});
