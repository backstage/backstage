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

import { onlyExitedChildren, waitFor } from './helpers';

describe('waitFor', () => {
  it('should wait for true', async () => {
    const fn = jest.fn().mockReturnValue(true);
    await waitFor(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should time out', async () => {
    const fn = jest.fn().mockReturnValue(false);
    await expect(waitFor(fn, 1)).rejects.toThrow(
      'Timed out while waiting for condition',
    );
    expect(fn).toHaveBeenCalled();
  });
});

describe('onlyExitedChildren', () => {
  it('accepts only reports of children that exited during taskkill', () => {
    const report =
      'ERROR: The process with PID 1124 (child process of PID 5764) could not be terminated.\r\n' +
      'Reason: There is no running instance of the task.\r\n';
    expect(onlyExitedChildren(report + report.replace('1124', '3024'))).toBe(
      true,
    );
    expect(
      onlyExitedChildren(
        report +
          report.replace(
            'There is no running instance of the task.',
            'Access is denied.',
          ),
      ),
    ).toBe(false);
    expect(onlyExitedChildren(`${report}Unexpected diagnostic`)).toBe(false);
    expect(onlyExitedChildren('')).toBe(false);
  });
});
