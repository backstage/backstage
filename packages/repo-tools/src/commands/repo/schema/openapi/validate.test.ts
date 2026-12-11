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

import fs from 'fs-extra';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { bulkCommand } from './validate';
import { OPENAPI_MANIFEST_FILE } from '../../../../lib/openapi/constants';
import { writeManifest } from '../../../../lib/openapi/manifest';

const mockDir = createMockDirectory();
overrideTargetPaths(mockDir.path);

describe('validate command', () => {
  const originalCwd = process.cwd();

  const generatedDir = 'packages/foo-client/src/schema/openapi/generated';
  const manifestPath = `${generatedDir}/${OPENAPI_MANIFEST_FILE}`;

  const run = async (options?: { strict?: boolean }) => {
    jest.clearAllMocks();
    await bulkCommand(['packages/foo-client'], options);
    const output = (console.log as jest.Mock).mock.calls
      .concat((console.warn as jest.Mock).mock.calls)
      .map(call => call.join(' '))
      .join('\n');
    return {
      output,
      failed: (process.exit as unknown as jest.Mock).mock.calls.length > 0,
    };
  };

  beforeEach(async () => {
    // The client package has no local spec, which is the common case for
    // generated clients, so only the manifest check runs.
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'root',
        workspaces: { packages: ['packages/*'] },
      }),
      'packages/foo-client/package.json': JSON.stringify({
        name: 'foo-client',
        version: '1.0.0',
      }),
      [`${generatedDir}/index.ts`]: 'export {};\n',
      'specs/foo/src/schema/openapi.yaml':
        'openapi: 3.0.3\ninfo:\n  title: a\n  version: "1"\npaths: {}\n',
    });
    await writeManifest({
      kind: 'client',
      generatedDir: mockDir.resolve(generatedDir),
      specPath: mockDir.resolve('specs/foo/src/schema/openapi.yaml'),
    });

    // Package paths from the runner are relative to the working directory.
    process.chdir(mockDir.path);
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    jest.restoreAllMocks();
  });

  it('only fails on warnings in strict mode, and always on edited files', async () => {
    // Freshly generated output passes in both modes.
    await expect(run()).resolves.toMatchObject({ failed: false });
    await expect(run({ strict: true })).resolves.toMatchObject({
      failed: false,
    });

    // The generator version is read from this package, so a version change is
    // simulated by recording a different version in the manifest.
    const manifest = await fs.readJson(mockDir.resolve(manifestPath));
    manifest.generator.openapiGenerator = '0.0.0';
    await fs.writeJson(mockDir.resolve(manifestPath), manifest);

    let result = await run();
    expect(result.failed).toBe(false);
    expect(result.output).toContain('different generator version.');

    result = await run({ strict: true });
    expect(result.failed).toBe(true);
    expect(result.output).toContain('different generator version.');
    expect(result.output).toContain('generate --client-package');

    // Outdated templates are an error regardless of the mode.
    manifest.generator.templateSha256 = 'outdated';
    await fs.writeJson(mockDir.resolve(manifestPath), manifest);

    for (const strict of [false, true]) {
      result = await run({ strict });
      expect(result.failed).toBe(true);
      expect(result.output).toContain('out-of-date templates');
    }

    // Hand-edited generated files are an error regardless of the mode.
    await writeManifest({
      kind: 'client',
      generatedDir: mockDir.resolve(generatedDir),
      specPath: mockDir.resolve('specs/foo/src/schema/openapi.yaml'),
    });
    mockDir.addContent({
      [`${generatedDir}/index.ts`]: 'export const a = 1;\n',
    });

    for (const strict of [false, true]) {
      result = await run({ strict });
      expect(result.failed).toBe(true);
      expect(result.output).toContain('changed: a file was edited');
    }

    // A missing manifest only warns by default.
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'root',
        workspaces: { packages: ['packages/*'] },
      }),
      'packages/foo-client/package.json': JSON.stringify({
        name: 'foo-client',
        version: '1.0.0',
      }),
      [`${generatedDir}/index.ts`]: 'export {};\n',
    });

    result = await run();
    expect(result.failed).toBe(false);
    expect(result.output).toContain(`has no \`${OPENAPI_MANIFEST_FILE}\``);

    result = await run({ strict: true });
    expect(result.failed).toBe(true);
    expect(result.output).toContain(`has no \`${OPENAPI_MANIFEST_FILE}\``);
  });
});
