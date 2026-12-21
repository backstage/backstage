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
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { readFile } from 'node:fs/promises';
import {
  OUTPUT_PATH,
  YAML_SCHEMA_PATH,
} from '../../../../../lib/openapi/constants';
import { runOutputWithStderr } from '../../../../../lib/runOutputWithStderr';
import { command as generateClient } from './client';
import { command as generateServer } from './server';

jest.mock('../../../../../lib/runOutputWithStderr');

it('preserves generated clients and servers when TypeScript is missing', async () => {
  const project = createMockDirectory();
  const client = `client/${OUTPUT_PATH}/index.ts`;
  const server = `${OUTPUT_PATH}/index.ts`;
  project.setContent({
    'package.json': '{}',
    [YAML_SCHEMA_PATH]: `
      openapi: 3.0.0
      info: { title: Test, version: 1.0.0 }
      paths: {}
    `,
    [client]: 'existing client',
    [server]: 'existing server',
  });

  const paths = overrideTargetPaths(project.path);
  try {
    const message = "Could not find the 'typescript' package";
    await expect(generateClient('client')).rejects.toThrow(message);
    await expect(generateServer({})).rejects.toThrow(message);
    expect(runOutputWithStderr).not.toHaveBeenCalled();
    expect(await readFile(project.resolve(client), 'utf8')).toBe(
      'existing client',
    );
    expect(await readFile(project.resolve(server), 'utf8')).toBe(
      'existing server',
    );
  } finally {
    paths.restore();
  }
});
