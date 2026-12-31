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

import { resolve as resolvePath } from 'node:path';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { bulkCommand } from './validate';
import { runner } from '../../../../lib/runner';
import { verifyManifest } from '../../../../lib/openapi/manifest';

jest.mock('../../../../lib/runner');
jest.mock('../../../../lib/openapi/manifest');

const installationRootDir = resolvePath('/nonexistent');
overrideTargetPaths(installationRootDir);

const mockRunner = runner as jest.MockedFunction<typeof runner>;
const mockVerify = verifyManifest as jest.MockedFunction<typeof verifyManifest>;

describe('validate command', () => {
  const mockDir = createMockDirectory();

  beforeEach(() => {
    // Run the command for a single package that has no local spec, such as a
    // client package, and report errors the way the real runner does.
    mockRunner.mockImplementation(async (_paths, command) => {
      let resultText = '';
      try {
        await command(resolvePath(installationRootDir, 'packages/foo-client'));
      } catch (err) {
        resultText = err.message;
      }
      return [{ relativeDir: 'packages/foo-client', resultText }];
    });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(process, 'exit').mockImplementation((() => {}) as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('prints manifest warnings and passes without errors', async () => {
    mockVerify.mockResolvedValue({ errors: [], warnings: ['old generator'] });

    await bulkCommand();

    // The package is named by its path in the installation, not by the
    // absolute path that the runner passes
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringMatching(/^(\S*\[\d+m)?packages.foo-client: old generator/),
    );
    expect(process.exit).not.toHaveBeenCalled();
  });

  it('fails on manifest errors even without a local spec', async () => {
    mockVerify.mockResolvedValue({
      errors: ['Generated files changed.\nFix: run the generator'],
      warnings: [],
    });

    await bulkCommand();

    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Fix: run the generator'),
    );
    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it('reads the spec from spec.ts, falling back to router.ts from earlier versions', async () => {
    const yaml = [
      'openapi: 3.0.3',
      'info:',
      '  title: foo',
      "  version: '1'",
      'paths: {}',
    ].join('\n');
    const spec = JSON.stringify({
      openapi: '3.0.3',
      info: { title: 'foo', version: '1' },
      paths: {},
    });
    const upToDate = `export const spec = ${spec};\nexport default { spec };\n`;
    const stale = `export const spec = {};\n`;

    mockVerify.mockResolvedValue(null);
    // Every case gets its own directory, as imported modules are cached by path
    const validatePackage = async (generated: Record<string, string>) => {
      const name = Object.keys(generated).join('-');
      mockDir.addContent({
        [name]: {
          'src/schema/openapi.yaml': yaml,
          'src/schema/openapi/generated': generated,
        },
      });
      let resultText = '';
      mockRunner.mockImplementationOnce(async (_paths, command) => {
        await command(mockDir.resolve(name)).catch(err => {
          resultText = err.message;
        });
        return [];
      });
      await bulkCommand();
      return resultText;
    };

    // The router.ts next to an up to date spec.ts is not loaded
    await expect(
      validatePackage({ 'spec.ts': upToDate, 'router.ts': stale }),
    ).resolves.toBe('');
    await expect(
      validatePackage({ 'router.ts': `export const spec = ${spec};\n` }),
    ).resolves.toBe('');
    await expect(validatePackage({ 'spec.ts': stale })).resolves.toContain(
      'do not match',
    );
  });
});
