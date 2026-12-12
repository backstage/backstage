/*
 * Copyright 2025 The Backstage Authors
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

import type { CliCommandContext } from '@backstage/cli-node';
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const mockUpsertInstance = jest.fn();
const mockGetInstanceByName = jest.fn();
const mockCliFlags: {
  backendUrl: string | undefined;
  noBrowser: boolean;
  instance: string | undefined;
} = {
  backendUrl: 'https://backstage.example.com',
  noBrowser: true,
  instance: 'test-instance',
};
const mockWithMetadataLock = jest
  .fn()
  .mockImplementation((fn: Function) => fn());

const mockSecretStoreSet = jest.fn();
jest.mock('../lib/storage', () => ({
  upsertInstance: (...args: any[]) => mockUpsertInstance(...args),
  getInstanceByName: (...args: any[]) => mockGetInstanceByName(...args),
  withMetadataLock: (...args: any[]) => mockWithMetadataLock(...args),
  getAllInstances: jest
    .fn()
    .mockResolvedValue({ instances: [], selected: undefined }),
}));

jest.mock('@internal/cli', () => ({
  getSecretStore: jest.fn().mockResolvedValue({
    set: (...args: any[]) => mockSecretStoreSet(...args),
  }),
  getAuthInstanceService: jest.fn().mockReturnValue('test-service'),
}));

jest.mock('cleye', () => ({
  cli: jest.fn(() => ({ flags: mockCliFlags })),
}));

const mockWaitForCode = jest.fn().mockResolvedValue({
  code: 'test-code',
  state: 'test-state',
});
const mockClose = jest.fn();
jest.mock('../lib/localServer', () => ({
  startCallbackServer: jest.fn().mockResolvedValue({
    url: 'http://localhost:9999/callback',
    waitForCode: () => mockWaitForCode(),
    close: () => mockClose(),
  }),
}));

jest.mock('../lib/pkce', () => ({
  generateVerifier: jest.fn().mockReturnValue('test-verifier'),
  challengeFromVerifier: jest.fn().mockReturnValue('test-challenge'),
}));

jest.mock('../lib/http', () => ({
  httpJson: jest.fn().mockResolvedValue({
    access_token: 'new-access-token',
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: 'new-refresh-token',
  }),
}));

jest.mock('node:crypto', () => ({
  randomBytes: jest.fn().mockReturnValue({
    toString: () => 'test-state',
  }),
}));

jest.mock('node:child_process', () => ({ spawn: jest.fn() }));
jest.mock('fs-extra', () => ({ readFile: jest.fn() }));
jest.mock('yaml', () => ({ parse: jest.fn() }));
jest.mock('inquirer', () => ({ prompt: jest.fn() }));

import loginCommand from './login';
import { httpJson } from '../lib/http';
import fs from 'fs-extra';
import YAML from 'yaml';

// Mock global fetch for the metadata endpoint check
const originalFetch = global.fetch;
beforeAll(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({}),
  }) as any;
});
afterAll(() => {
  global.fetch = originalFetch;
});

const baseContext: CliCommandContext = {
  args: [],
  info: { name: 'login', description: 'Log in to Backstage' },
} as unknown as CliCommandContext;

describe('login command - metadata preservation', () => {
  let stdoutSpy: jest.SpiedFunction<typeof process.stdout.write>;
  let stderrSpy: jest.SpiedFunction<typeof process.stderr.write>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCliFlags.backendUrl = 'https://backstage.example.com';
    mockCliFlags.noBrowser = true;
    mockCliFlags.instance = 'test-instance';
    mockWithMetadataLock.mockImplementation((fn: Function) => fn());
    stdoutSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    stderrSpy = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);
  });

  afterEach(() => {
    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
  });

  it('preserves metadata and selected flag when re-logging into an existing instance', async () => {
    mockGetInstanceByName.mockResolvedValue({
      name: 'test-instance',
      baseUrl: 'https://backstage.example.com',
      clientId: 'old-client',
      issuedAt: 1000,
      accessTokenExpiresAt: 2000,
      selected: true,
      metadata: { pluginSources: ['catalog', 'scaffolder'] },
    });

    await loginCommand({
      ...baseContext,
      args: [
        '--backendUrl',
        'https://backstage.example.com',
        '--instance',
        'test-instance',
        '--noBrowser',
      ],
    });

    expect(httpJson).toHaveBeenCalledWith(
      'https://backstage.example.com/api/auth/v1/token',
      expect.objectContaining({
        body: {
          grant_type: 'authorization_code',
          client_id:
            'https://backstage.example.com/api/auth/.well-known/oauth-client/cli.json',
          code: 'test-code',
          redirect_uri: 'http://localhost:9999/callback',
          code_verifier: 'test-verifier',
        },
      }),
    );

    expect(mockUpsertInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'test-instance',
        selected: true,
        metadata: { pluginSources: ['catalog', 'scaffolder'] },
      }),
    );
  });

  it('sets metadata and selected to undefined for a new instance', async () => {
    mockGetInstanceByName.mockRejectedValue(new Error('Not found'));

    await loginCommand({
      ...baseContext,
      args: [
        '--backendUrl',
        'https://backstage.example.com',
        '--instance',
        'new-instance',
        '--noBrowser',
      ],
    });

    expect(mockUpsertInstance).toHaveBeenCalledWith(
      expect.objectContaining({
        selected: undefined,
        metadata: undefined,
      }),
    );
  });

  it('discovers root and package app config files using globs', async () => {
    const originalCwd = process.cwd();
    const cwd = mkdtempSync(path.join(os.tmpdir(), 'backstage-login-'));
    const resolvedCwd = realpathSync(cwd);
    const files = [
      'app-config.yaml',
      'app-config.dev.yaml',
      'packages/app/app-config.yaml',
      'packages/app/app-config.dev.yaml',
    ];

    for (const file of files) {
      const fullPath = path.join(cwd, file);
      mkdirSync(path.dirname(fullPath), { recursive: true });
      writeFileSync(fullPath, 'config');
    }
    mkdirSync(path.join(cwd, 'app-config.directory.yaml'));

    mockCliFlags.backendUrl = undefined;
    mockCliFlags.instance = undefined;
    jest
      .mocked(
        fs.readFile as (file: string, encoding: 'utf8') => Promise<string>,
      )
      .mockResolvedValue('config');
    jest.mocked(YAML.parse).mockReturnValue({
      backend: { baseUrl: 'https://backstage.example.com' },
    });

    try {
      process.chdir(cwd);
      await loginCommand({ ...baseContext, args: [] });
    } finally {
      process.chdir(originalCwd);
      rmSync(cwd, { recursive: true, force: true });
    }

    expect(fs.readFile).toHaveBeenCalledTimes(files.length);
    for (const file of files) {
      expect(fs.readFile).toHaveBeenCalledWith(
        path.resolve(resolvedCwd, file),
        'utf8',
      );
    }
  });
});
