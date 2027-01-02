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

import { cli } from 'cleye';
import { ESLint } from 'eslint';
import lint from './lint';

jest.mock('cleye', () => ({ cli: jest.fn() }));
jest.mock('@backstage/cli-common', () => ({
  targetPaths: {
    dir: '/workspace/apps/backstage/package',
    workspaceRootDir: '/workspace',
    installationRootDir: '/workspace/apps/backstage',
  },
}));
jest.mock('eslint', () => {
  const MockESLint = jest.fn();
  return {
    ESLint: MockESLint,
    loadESLint: async () =>
      Object.assign(MockESLint, { configType: 'eslintrc' }),
  };
});

const mockLoadFormatter = jest.fn();
const mockCli = cli as jest.Mock;

describe('package lint formatter resolution', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (ESLint as unknown as jest.Mock).mockImplementation(() => ({
      lintFiles: jest.fn().mockResolvedValue([]),
      loadFormatter: mockLoadFormatter.mockResolvedValue({
        format: jest.fn().mockReturnValue(''),
      }),
    }));
  });

  const friendly = require.resolve('eslint-formatter-friendly');

  it.each([
    // The formatter prints paths relative to the installation
    ['eslint-formatter-friendly', friendly, [['/workspace/apps/backstage']]],
    ['friendly', friendly, []],
    ['json', 'json', []],
    ['./custom-formatter.js', './custom-formatter.js', []],
  ])(
    'loads the %s formatter',
    async (format, expectedFormat, expectedChdirCalls) => {
      mockCli.mockReturnValue({ flags: { format }, _: [] });
      const chdir = jest.spyOn(process, 'chdir').mockImplementation(() => {});
      try {
        await lint({ args: [], info: { usage: 'package lint' } } as any);
        expect(mockLoadFormatter).toHaveBeenCalledWith(expectedFormat);
        expect(chdir.mock.calls).toEqual(expectedChdirCalls);
      } finally {
        chdir.mockRestore();
      }
    },
  );
});
