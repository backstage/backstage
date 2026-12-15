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

import { runOutput } from '@backstage/cli-common';
import fs from 'fs-extra';
import os from 'node:os';
import path from 'node:path';
import { runCatalogFileReaderE2e } from './runCommand';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  runOutput: jest.fn(),
}));

describe('runCatalogFileReaderE2e', () => {
  let appDir: string;
  const backendSource = 'const backend = createBackend();\nbackend.start();\n';

  beforeEach(async () => {
    appDir = await fs.mkdtemp(path.join(os.tmpdir(), 'catalog-e2e-app-'));
    await fs.ensureDir(path.join(appDir, 'packages/backend/src'));
    await fs.ensureDir(path.join(appDir, 'packages/app/e2e-tests'));
    await fs.writeFile(
      path.join(appDir, 'packages/backend/src/index.ts'),
      backendSource,
    );
    jest.mocked(runOutput).mockReset();
  });

  afterEach(async () => {
    await fs.remove(appDir);
  });

  it('installs the temporary tests and restores the app after success or failure', async () => {
    const backendEntry = path.join(appDir, 'packages/backend/src/index.ts');
    const testModule = path.join(
      appDir,
      'packages/backend/src/catalogFileReaderE2e.ts',
    );
    const testFile = path.join(
      appDir,
      'packages/app/e2e-tests/catalogFileReader.test.ts',
    );
    jest.mocked(runOutput).mockImplementationOnce(async (args, options) => {
      expect(args).toEqual(['yarn', 'test:e2e']);
      expect(options).toEqual(
        expect.objectContaining({
          cwd: appDir,
          env: expect.objectContaining({
            CI: undefined,
            APP_CONFIG_backend_listen_host: '127.0.0.1',
            CATALOG_FILE_E2E_BACKEND_DIR: path.join(appDir, 'packages/backend'),
            CATALOG_FILE_E2E_URL: 'http://127.0.0.1:7007',
            CATALOG_FILE_E2E_TOKEN: expect.stringMatching(/^[0-9a-f]{64}$/),
          }),
        }),
      );
      expect(await fs.readFile(backendEntry, 'utf8')).toContain(
        "backend.add(import('./catalogFileReaderE2e'));",
      );
      expect(await fs.pathExists(testModule)).toBe(true);
      expect(await fs.pathExists(testFile)).toBe(true);
      return '';
    });

    await runCatalogFileReaderE2e(appDir);
    expect(await fs.readFile(backendEntry, 'utf8')).toBe(backendSource);
    expect(await fs.pathExists(testModule)).toBe(false);
    expect(await fs.pathExists(testFile)).toBe(false);

    jest
      .mocked(runOutput)
      .mockRejectedValueOnce(new Error('Playwright failed'));
    await expect(runCatalogFileReaderE2e(appDir)).rejects.toThrow(
      'Playwright failed',
    );
    expect(await fs.readFile(backendEntry, 'utf8')).toBe(backendSource);
    expect(await fs.pathExists(testModule)).toBe(false);
    expect(await fs.pathExists(testFile)).toBe(false);

    await fs.writeFile(testFile, 'existing file');
    await expect(runCatalogFileReaderE2e(appDir)).rejects.toThrow(
      'Unable to prepare catalog file location E2E tests',
    );
    expect(await fs.readFile(testFile, 'utf8')).toBe('existing file');
    expect(await fs.readFile(backendEntry, 'utf8')).toBe(backendSource);
  });
});
