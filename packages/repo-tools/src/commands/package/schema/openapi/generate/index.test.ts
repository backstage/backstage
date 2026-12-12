/*
 * Copyright 2024 The Backstage Authors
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

import { createMockDirectory } from '@backstage/backend-test-utils';
import path from 'node:path';

jest.mock(
  'lodash',
  () =>
    ({
      ...jest.requireActual('lodash'),
      debounce: (fn: any) => fn,
    } as any as typeof import('lodash')),
);

describe('generateOpenApiSchema', () => {
  const inputDir = createMockDirectory();
  const outputDir = createMockDirectory();

  beforeEach(() => {
    inputDir.clear();
    outputDir.clear();

    inputDir.addContent({
      'openapi.yaml': `
          openapi: 3.0.0
          info:
            title: Test API
            version: 1.0.0
          paths:
            /test:
              get:
                responses:
                  '200':
                    description: OK
        `,
    });
    jest.mock('../../../../../lib/openapi/helpers', () => ({
      ...jest.requireActual('../../../../../lib/openapi/helpers'),
      getPathToCurrentOpenApiSpec: jest.fn(() =>
        Promise.resolve(path.join(inputDir.path, 'openapi.yaml')),
      ),
      loadAndValidateOpenApiYaml: jest.fn(),
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should handle watch mode', async () => {
    const generateClientMock = jest.fn();
    const generateServerMock = jest.fn();
    jest.doMock('./client', () => ({ command: generateClientMock }));
    jest.doMock('./server', () => ({ command: generateServerMock }));

    const mockWatch = jest.fn();
    jest.mock('chokidar', () => ({
      watch: mockWatch,
    }));
    let resolve: (val?: any) => void;
    const block = () =>
      new Promise(res => {
        resolve = res;
      });
    jest.mock('../../../../../lib/runner', () => ({
      block,
    }));

    const mockOn: Record<string, any> = {};
    mockWatch.mockReturnValue({
      on: jest.fn((event, cb) => {
        console.log(event);
        mockOn[event] = cb;
      }),
    } as any);

    // Same logic as https://github.com/backstage/backstage/blob/547e41da5ac497e5a606c08c8fb57b429687d5f7/packages/repo-tools/src/commands/index.ts#L278-L297
    const {
      default: { command },
    } = (await import('./index')) as unknown as {
      default: typeof import('./index');
    };

    const actions = async () => {
      while (!mockOn.ready) {
        // Wait for the watcher to be registered
        await new Promise(r => setTimeout(r, 100));
      }

      expect(generateClientMock).toHaveBeenCalledTimes(1);
      mockOn.change();
      // Wait for the debounce to finish with the initial load.
      await new Promise(r => setTimeout(r, 500));
      expect(generateClientMock).toHaveBeenCalledTimes(2);
      resolve();
    };

    await Promise.all([
      actions(),
      command({ watch: true, clientPackage: 'test123' }),
    ]);
  });

  it('should exit with a non-zero code once all generators have settled if any of them fail', async () => {
    jest.resetModules();
    let serverFinished = false;
    const generateClientMock = jest
      .fn()
      .mockRejectedValue(new Error('OpenAPI client generation failed.'));
    const generateServerMock = jest.fn(async () => {
      await new Promise(r => setTimeout(r, 50));
      serverFinished = true;
    });
    jest.doMock('./client', () => ({ command: generateClientMock }));
    jest.doMock('./server', () => ({ command: generateServerMock }));
    jest.doMock('../../../../../lib/openapi/helpers', () => ({
      ...jest.requireActual('../../../../../lib/openapi/helpers'),
      getPathToCurrentOpenApiSpec: jest.fn(() =>
        Promise.resolve(path.join(inputDir.path, 'openapi.yaml')),
      ),
      loadAndValidateOpenApiYaml: jest.fn(),
    }));

    let serverFinishedAtExit = false;
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation((() => {
      serverFinishedAtExit = serverFinished;
    }) as any);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const {
      default: { command },
    } = (await import('./index')) as unknown as {
      default: typeof import('./index');
    };

    await command({ clientPackage: 'test123', server: true });

    expect(generateClientMock).toHaveBeenCalledTimes(1);
    expect(generateServerMock).toHaveBeenCalledTimes(1);
    expect(serverFinishedAtExit).toBe(true);
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('OpenAPI client generation failed.'),
    );
  });

  it('should report all failures when both client and server generation fail', async () => {
    jest.resetModules();
    const generateClientMock = jest
      .fn()
      .mockRejectedValue(new Error('OpenAPI client generation failed'));
    const generateServerMock = jest
      .fn()
      .mockRejectedValue(new Error('OpenAPI server stub generation failed'));
    jest.doMock('./client', () => ({ command: generateClientMock }));
    jest.doMock('./server', () => ({ command: generateServerMock }));
    jest.doMock('../../../../../lib/openapi/helpers', () => ({
      ...jest.requireActual('../../../../../lib/openapi/helpers'),
      getPathToCurrentOpenApiSpec: jest.fn(() =>
        Promise.resolve(path.join(inputDir.path, 'openapi.yaml')),
      ),
      loadAndValidateOpenApiYaml: jest.fn(),
    }));

    const exitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as any);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const {
      default: { command },
    } = (await import('./index')) as unknown as {
      default: typeof import('./index');
    };

    await command({ clientPackage: 'test123', server: true });

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(
        /OpenAPI client generation failed[\s\S]*OpenAPI server stub generation failed/,
      ),
    );
  });

  describe('--client-runtimes', () => {
    async function runCommand(opts: Record<string, unknown>) {
      jest.resetModules();
      const generateClientMock = jest.fn();
      jest.doMock('./client', () => ({ command: generateClientMock }));
      jest.doMock('./server', () => ({ command: jest.fn() }));
      jest.doMock('../../../../../lib/openapi/helpers', () => ({
        ...jest.requireActual('../../../../../lib/openapi/helpers'),
        getPathToCurrentOpenApiSpec: jest.fn(() =>
          Promise.resolve(path.join(inputDir.path, 'openapi.yaml')),
        ),
        loadAndValidateOpenApiYaml: jest.fn(),
      }));
      const exitSpy = jest.spyOn(process, 'exit').mockImplementation((() => {
        throw new Error('process.exit');
      }) as any);
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      const {
        default: { command },
      } = (await import('./index')) as unknown as {
        default: typeof import('./index');
      };
      const result = await command(opts).then(
        () => undefined,
        error => error,
      );
      return { generateClientMock, exitSpy, logSpy, result };
    }

    it('passes the parsed runtimes to the client generator', async () => {
      const { generateClientMock, exitSpy } = await runCommand({
        clientPackage: 'test123',
        clientRuntimes: 'frontend,backend',
      });

      expect(exitSpy).not.toHaveBeenCalled();
      expect(generateClientMock).toHaveBeenCalledWith(
        'test123',
        undefined,
        ['frontend', 'backend'],
        expect.anything(),
      );
    });

    it('generates no extra runtimes by default', async () => {
      const { generateClientMock } = await runCommand({
        clientPackage: 'test123',
      });

      expect(generateClientMock).toHaveBeenCalledWith(
        'test123',
        undefined,
        [],
        expect.anything(),
      );
    });

    it('exits with an error for an unknown runtime', async () => {
      const { generateClientMock, exitSpy, logSpy } = await runCommand({
        clientPackage: 'test123',
        clientRuntimes: 'frontend,mobile',
      });

      expect(exitSpy).toHaveBeenCalledWith(1);
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining("Unknown client runtime 'mobile'"),
      );
      expect(generateClientMock).not.toHaveBeenCalled();
    });

    it('exits with an error when used without a client package', async () => {
      const { exitSpy, logSpy } = await runCommand({
        server: true,
        clientRuntimes: 'backend',
      });

      expect(exitSpy).toHaveBeenCalledWith(1);
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('requires --client-package'),
      );
    });
  });
});
