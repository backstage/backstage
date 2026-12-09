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

jest.mock('./loadOpen');
jest.mock('node:child_process');

import { execFileSync } from 'node:child_process';
import { openBrowser } from './openBrowser';
import { isOpenInstalled, loadOpen } from './loadOpen';

describe('openBrowser', () => {
  const originalEnv = process.env;
  const originalPlatform = process.platform;
  let openMock: jest.Mock;
  let subprocess: { once: jest.Mock };

  const setPlatform = (platform: string) =>
    Object.defineProperty(process, 'platform', { value: platform });

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.BROWSER;
    delete process.env.BROWSER_ARGS;
    // The AppleScript branch is opt-in per test.
    setPlatform('linux');

    subprocess = { once: jest.fn() };
    openMock = jest.fn().mockResolvedValue(subprocess);
    jest.mocked(isOpenInstalled).mockReturnValue(true);
    jest
      .mocked(loadOpen)
      .mockResolvedValue({ default: openMock } as unknown as Awaited<
        ReturnType<typeof loadOpen>
      >);
  });

  afterEach(() => {
    process.env = originalEnv;
    setPlatform(originalPlatform);
    jest.clearAllMocks();
  });

  it('returns false when BROWSER=none', async () => {
    process.env.BROWSER = 'none';
    await expect(openBrowser('http://example.com')).resolves.toBe(false);
  });

  it('warns and returns false when the fallback needs the missing open peer dependency', async () => {
    jest.mocked(isOpenInstalled).mockReturnValue(false);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(openBrowser('http://example.com')).resolves.toBe(false);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("optional 'open' peer dependency"),
    );
    warn.mockRestore();
  });

  it('reuses a macOS Chromium tab without the open peer dependency', async () => {
    jest.mocked(isOpenInstalled).mockReturnValue(false);
    setPlatform('darwin');
    jest.mocked(execFileSync).mockReturnValue('');
    await expect(openBrowser('http://example.com')).resolves.toBe(true);
    expect(openMock).not.toHaveBeenCalled();
  });

  it('opens the default browser when BROWSER is unset', async () => {
    await expect(openBrowser('http://example.com')).resolves.toBe(true);
    expect(openMock).toHaveBeenCalledWith('http://example.com', {
      app: undefined,
      wait: false,
    });
  });

  it('resolves to false when open fails', async () => {
    openMock.mockRejectedValue(new Error('spawn failed'));
    await expect(openBrowser('http://example.com')).resolves.toBe(false);
  });

  it('passes BROWSER and BROWSER_ARGS as an app name and arguments', async () => {
    process.env.BROWSER = 'firefox';
    process.env.BROWSER_ARGS = '--private-window --new-tab';
    await expect(openBrowser('http://example.com')).resolves.toBe(true);
    expect(openMock).toHaveBeenCalledWith('http://example.com', {
      app: { name: 'firefox', arguments: ['--private-window', '--new-tab'] },
      wait: false,
    });
    // A missing browser must not crash the process with an unhandled 'error'.
    expect(subprocess.once).toHaveBeenCalledWith('error', expect.any(Function));
  });

  it('reuses a running Chromium tab on macOS without re-encoding the URL', async () => {
    setPlatform('darwin');
    // pgrep finds nothing until Chrome, then osascript succeeds.
    jest.mocked(execFileSync).mockImplementation((_file, args) => {
      if (args?.[0] === '-x' && args[1] !== 'Google Chrome') {
        throw new Error('no such process');
      }
      return '';
    });

    await expect(openBrowser('http://example.com/?to=a%2Fb')).resolves.toBe(
      true,
    );
    expect(execFileSync).toHaveBeenCalledWith(
      'osascript',
      ['-', 'http://example.com/?to=a%2Fb', 'Google Chrome'],
      // stdin must stay piped; osascript reads an empty script from /dev/null
      // and exits 0, which would look like success.
      {
        input: expect.stringContaining('on run argv'),
        stdio: ['pipe', 'ignore', 'ignore'],
      },
    );
    expect(openMock).not.toHaveBeenCalled();
  });

  it('tries Chromium browsers in priority order, including long app names', async () => {
    setPlatform('darwin');
    // Only Google Chrome Beta is running.
    jest.mocked(execFileSync).mockImplementation((file, args) => {
      if (file === 'pgrep' && args?.[1] !== 'Google Chrome Beta') {
        throw new Error('no such process');
      }
      return '';
    });

    await expect(openBrowser('http://example.com')).resolves.toBe(true);
    expect(execFileSync).toHaveBeenNthCalledWith(
      1,
      'pgrep',
      ['-x', 'Google Chrome Canary'],
      { stdio: 'ignore' },
    );
    expect(execFileSync).toHaveBeenNthCalledWith(
      2,
      'pgrep',
      ['-x', 'Google Chrome Dev'],
      { stdio: 'ignore' },
    );
    expect(execFileSync).toHaveBeenLastCalledWith(
      'osascript',
      ['-', 'http://example.com', 'Google Chrome Beta'],
      expect.objectContaining({ stdio: ['pipe', 'ignore', 'ignore'] }),
    );
    expect(openMock).not.toHaveBeenCalled();
  });
});
