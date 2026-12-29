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

import runTest from './test';

const mockBuildArgv = jest.fn();
const mockRun = jest.fn();
jest.mock('jest', () => ({
  buildArgv: mockBuildArgv,
  run: mockRun,
}));

it('prints help through the Jest parser when available and supports older Jest versions', async () => {
  const info = { name: 'package test', usage: 'example package test' };
  await runTest({ args: ['--help'], info });
  expect(mockBuildArgv).toHaveBeenCalledWith(['--help']);
  expect(mockRun).not.toHaveBeenCalled();

  const olderJest = jest.requireMock('jest');
  delete olderJest.buildArgv;
  await runTest({ args: ['--help'], info });
  expect(mockRun).toHaveBeenCalledWith(expect.arrayContaining(['--help']));
});
