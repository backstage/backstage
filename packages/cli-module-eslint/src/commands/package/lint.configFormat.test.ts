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

import fs from 'node:fs';
import os from 'node:os';
import { basename, join as joinPath } from 'node:path';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import type { CliCommandContext } from '@backstage/cli-node';
import lint from './lint';

describe('package lint', () => {
  const tmpDir = fs.mkdtempSync(joinPath(os.tmpdir(), 'backstage-lint-'));

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function runLint(files: Record<string, string>) {
    const dir = fs.mkdtempSync(joinPath(tmpDir, 'pkg-'));
    for (const [name, content] of Object.entries(files)) {
      fs.writeFileSync(joinPath(dir, name), content);
    }
    const restore = overrideTargetPaths(dir).restore;
    const logSpy = jest.spyOn(console, 'log').mockImplementation();
    const exitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation((() => undefined) as never);
    try {
      await lint({
        args: ['--format', 'json'],
        info: { name: 'lint', usage: 'backstage-cli package lint' },
      } as unknown as CliCommandContext);
      const results: { filePath: string; messages: { ruleId: string }[] }[] =
        JSON.parse(String(logSpy.mock.calls[0][0]));
      return {
        reports: results.flatMap(r =>
          r.messages.map(m => `${basename(r.filePath)}: ${m.ruleId}`),
        ),
        exitCode: exitSpy.mock.calls[0]?.[0],
      };
    } finally {
      restore();
      logSpy.mockRestore();
      exitSpy.mockRestore();
    }
  }

  it('lints with either the flat or the eslintrc config format', async () => {
    // An eslint.config.js file selects flat config, where the `files` patterns
    // of the config, rather than the CLI's own set of file extensions, decide
    // which files are linted. The default patterns don't include .jsx files.
    await expect(
      runLint({
        'eslint.config.js': `module.exports = [
          { rules: { 'no-debugger': 'error' } },
        ];`,
        'index.jsx': 'debugger;\n',
        'other.mjs': 'debugger;\n',
      }),
    ).resolves.toEqual({
      reports: ['other.mjs: no-debugger'],
      exitCode: 1,
    });

    // Without it, the .eslintrc config is used along with the CLI's own set of
    // file extensions
    await expect(
      runLint({
        '.eslintrc.json': JSON.stringify({
          root: true,
          rules: { 'no-debugger': 'error' },
        }),
        'index.jsx': 'debugger;\n',
        'other.mjs': 'debugger;\n',
      }),
    ).resolves.toEqual({
      reports: ['index.jsx: no-debugger', 'other.mjs: no-debugger'],
      exitCode: 1,
    });
  });
});
