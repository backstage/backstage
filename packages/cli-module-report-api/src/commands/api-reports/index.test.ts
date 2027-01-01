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

import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import apiReports from './index';

function run(...args: string[]) {
  return apiReports({
    args,
    info: { name: 'api-reports', usage: 'backstage-repo-tools api-reports' },
  });
}

describe('api-reports', () => {
  let root: string;
  let paths: ReturnType<typeof overrideTargetPaths>;
  const file = (name: string) => join(root, name);
  const read = (name: string) => readFile(file(name), 'utf8');
  const write = (name: string, content: string) =>
    writeFile(file(name), content);

  beforeEach(async () => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    root = await mkdtemp(join(tmpdir(), 'api-reports-'));
    paths = overrideTargetPaths(root);
    await write(
      'package.json',
      JSON.stringify({ private: true, workspaces: ['packages/*'] }),
    );
    await write(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: {
          types: [],
          module: 'esnext',
          moduleResolution: 'bundler',
        },
      }),
    );
    for (const name of ['api', 'shared']) {
      await mkdir(file(`packages/${name}/src`), { recursive: true });
      await write(
        `packages/${name}/package.json`,
        JSON.stringify({
          name,
          backstage: { role: 'common-library' },
          main: 'src/index.ts',
        }),
      );
    }
    await write(
      'packages/shared/src/index.ts',
      '/** @public */\nexport interface Options { label: string }',
    );
    await write(
      'packages/api/src/index.ts',
      "export { type Options } from '../../shared/src/index';",
    );
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    paths.restore();
    await rm(root, { recursive: true, force: true });
  });

  it('explains retired flags and accepts redundant compilation requests', async () => {
    await expect(run('--docs')).rejects.toThrow('TypeDoc');
    await expect(run('--omit-messages', 'ae-undocumented')).rejects.toThrow(
      'API Extractor',
    );
    await expect(run('-o', 'ae-undocumented')).rejects.toThrow('API Extractor');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await run('--tsc', 'packages/api');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Remove --tsc'));
    expect(await read('packages/api/report.api.md')).toContain('label: string');
  });

  it('keeps partial and full reports in sync without writing declarations', async () => {
    const report = 'packages/api/report.api.md';
    const stale = 'packages/api/report-alpha.api.md';
    await write(stale, 'stale');
    await write('packages/api/cli-report.md', 'CLI');
    await expect(run('--ci')).rejects.toThrow('Stale');
    expect(await read(stale)).toBe('stale');
    await expect(read(report)).rejects.toMatchObject({ code: 'ENOENT' });

    await run(file('packages/api'));
    expect(await read(report)).toContain('label: string');
    expect(await read('packages/api/cli-report.md')).toBe('CLI');
    await expect(read(stale)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(read('packages/shared/report.api.md')).rejects.toMatchObject({
      code: 'ENOENT',
    });

    await run();
    await run('--ci', file('packages/api'));
    await run('--ci');
    const files = await readdir(root);
    expect(files).not.toContain('dist-types');
    expect(files).not.toContain('.api-report-types');
  });

  it('preserves type-only exports, anonymous defaults and tags on callable components', async () => {
    await write(
      'packages/api/src/index.ts',
      `
      export type { Feature } from './feature';
      /** @public */
      export default function (arg: string) { return arg.length; }
      /** @public */
      export const View = () => 'text';
      View.title = 'Label';
    `,
    );
    await write(
      'packages/api/src/feature.ts',
      `
      /** @public */
      export class Feature { private constructor() {} }
    `,
    );
    await run(file('packages/api'));
    const report = await read('packages/api/report.api.md');
    expect(report).toContain('export type { Feature }');
    expect(report).not.toContain('export class Feature');
    expect(report).toMatch(/function _default\s*\(arg: string\): number/);
    expect(report).toContain('export default _default');
    expect(report).toContain('// @public\nexport function View');
    expect(report).toContain('// @public\nexport namespace View');
    await write(
      'packages/api/src/index.ts',
      '/** @alpha */\nexport const invalid = 1;',
    );
    await expect(
      run('--validate-release-tags', file('packages/api')),
    ).rejects.toThrow('Unexpected @alpha');
    expect(await read('packages/api/report.api.md')).toEqual(report);
  });

  it('leaves reports untouched when another package fails validation', async () => {
    const report = 'packages/api/report.api.md';
    await write(report, 'previous');
    await write(
      'packages/shared/src/index.ts',
      '/** @public */\nexport interface Options {}\nexport const missing = 1;',
    );
    await expect(run()).rejects.toThrow('Missing release tag on missing');
    expect(await read(report)).toBe('previous');
    await expect(read('packages/shared/report.api.md')).rejects.toMatchObject({
      code: 'ENOENT',
    });

    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(run('--ci', '--allow-all-warnings')).rejects.toThrow(
      'b/packages/api/report.api.md',
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('API warnings in'),
    );
    expect(await read(report)).toBe('previous');
    await expect(run('--allow-warnings', 'packages/api')).rejects.toThrow(
      'Missing release tag on missing',
    );
    await run('--allow-warnings', 'packages/shared');
    await run('--ci', '--allow-warnings', 'packages/shared');
    const updated = await read(report);
    await expect(run(file('packages/unknown'))).rejects.toThrow(
      'Invalid paths provided',
    );
    await write('tsconfig.json', '{"compilerOptions":{"invalidOption":true}}');
    await expect(run()).rejects.toThrow('invalidOption');
    expect(await read(report)).toBe(updated);
  });
});
