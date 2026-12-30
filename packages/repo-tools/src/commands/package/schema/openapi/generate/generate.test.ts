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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { getRelativePathToFile } from '../../../../../lib/openapi/helpers';
import { runOutputWithStderr } from '../../../../../lib/runOutputWithStderr';
import { command as generateClient } from './client';
import { command as generateServer } from './server';

jest.mock('../../../../../lib/runOutputWithStderr', () => ({
  runOutputWithStderr: jest.fn(),
}));

jest.mock('../../../../../lib/openapi/helpers', () => ({
  ...jest.requireActual('../../../../../lib/openapi/helpers'),
  getPathToCurrentOpenApiSpec: jest.fn(async () => '/spec/openapi.yaml'),
  getOpenApiGeneratorKey: jest.fn(async () => 'v3.0'),
  getRelativePathToFile: jest.fn(),
}));

const mockRunOutputWithStderr = runOutputWithStderr as jest.MockedFunction<
  typeof runOutputWithStderr
>;
const mockGetRelativePathToFile = getRelativePathToFile as jest.MockedFunction<
  typeof getRelativePathToFile
>;

describe('OpenAPI generator invocation', () => {
  const outputDir = createMockDirectory();

  beforeEach(() => {
    outputDir.clear();
    mockRunOutputWithStderr.mockReset();
    // Stop after the openapi-generator call, we only care about its arguments.
    mockRunOutputWithStderr.mockRejectedValue(new Error('stop'));
    mockGetRelativePathToFile.mockResolvedValue(outputDir.path);
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function getGeneratorArgs() {
    expect(mockRunOutputWithStderr).toHaveBeenCalledTimes(1);
    const [args] = mockRunOutputWithStderr.mock.calls[0];
    expect(args[0]).toBe('node');
    return args;
  }

  it.each([
    ['client', () => generateClient(outputDir.path).catch(() => {})],
    ['server', () => generateServer({}).catch(() => {})],
  ])(
    'puts all operations under a single tag when generating the %s',
    async (_name, generate) => {
      await generate();

      const args = getGeneratorArgs();
      expect(args).toContain(
        '--openapi-normalizer=SET_TAGS_FOR_ALL_OPERATIONS=default',
      );
    },
  );
});
