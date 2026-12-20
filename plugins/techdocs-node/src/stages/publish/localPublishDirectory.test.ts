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

import {
  overrideTargetPaths,
  TargetPathsOverride,
} from '@backstage/cli-common/testUtils';
import {
  createMockDirectory,
  mockServices,
} from '@backstage/backend-test-utils';
import { resolveLocalPublishDirectory } from './localPublishDirectory';

describe('resolveLocalPublishDirectory', () => {
  const storeDir = createMockDirectory({
    content: { 'backend/static/docs/index.html': 'store' },
  });
  const projectDir = createMockDirectory();
  let override: TargetPathsOverride | undefined;

  afterEach(() => {
    override?.restore();
    override = undefined;
  });

  it('uses a cache directory of the project when the directory is outside of it', () => {
    projectDir.setContent({ 'package.json': '{}' });
    override = overrideTargetPaths({ dir: projectDir.path });
    const logger = mockServices.logger.mock();

    expect(
      resolveLocalPublishDirectory(
        storeDir.resolve('backend/static/docs'),
        logger,
      ),
    ).toBe(projectDir.resolve('node_modules/.cache/backstage/techdocs'));
    expect(logger.info).toHaveBeenCalledWith(
      expect.stringContaining(
        `The static/docs directory of @backstage/plugin-techdocs-backend, ${storeDir.resolve(
          'backend/static/docs',
        )}, is outside of the project in ${projectDir.path}`,
      ),
    );
  });

  it('uses the directory when it is inside the project through a symlink', () => {
    projectDir.setContent({
      'package.json': '{}',
      'node_modules/.pnpm/backend/static/docs/index.html': 'backend',
      'node_modules/backend': ({ symlink }) => symlink('.pnpm/backend'),
    });
    override = overrideTargetPaths({ dir: projectDir.path });
    const logger = mockServices.logger.mock();
    const docsDir = projectDir.resolve('node_modules/backend/static/docs');

    expect(resolveLocalPublishDirectory(docsDir, logger)).toBe(docsDir);
    expect(logger.info).not.toHaveBeenCalled();
  });

  it('uses the directory of an installation nested in a pnpm workspace when the dependencies are in the workspace', () => {
    projectDir.setContent({
      'package.json': '{}',
      'pnpm-workspace.yaml': 'packages:\n  - backstage/packages/*\n',
      'node_modules/.pnpm/backend/static/docs/index.html': 'backend',
      'backstage/backstage.json': '{}',
      'backstage/packages/backend/package.json': '{}',
    });
    override = overrideTargetPaths({
      dir: projectDir.resolve('backstage/packages/backend'),
      workspaceRootDir: projectDir.path,
      installationRootDir: projectDir.resolve('backstage'),
    });
    const docsDir = projectDir.resolve(
      'node_modules/.pnpm/backend/static/docs',
    );

    expect(
      resolveLocalPublishDirectory(docsDir, mockServices.logger.mock()),
    ).toBe(docsDir);
  });

  it('uses a cache directory of the installation when it is nested in a workspace and the directory is outside of it', () => {
    projectDir.setContent({
      'package.json': '{}',
      'backstage/backstage.json': '{}',
    });
    override = overrideTargetPaths({
      dir: projectDir.resolve('backstage'),
      workspaceRootDir: projectDir.path,
      installationRootDir: projectDir.resolve('backstage'),
    });

    expect(
      resolveLocalPublishDirectory(
        storeDir.resolve('backend/static/docs'),
        mockServices.logger.mock(),
      ),
    ).toBe(
      projectDir.resolve('backstage/node_modules/.cache/backstage/techdocs'),
    );
  });

  it('uses the directory when no project is found from the working directory', () => {
    projectDir.setContent({});
    override = overrideTargetPaths({ dir: projectDir.path });
    const logger = mockServices.logger.mock();
    const docsDir = storeDir.resolve('backend/static/docs');

    expect(resolveLocalPublishDirectory(docsDir, logger)).toBe(docsDir);
    expect(logger.info).not.toHaveBeenCalled();
  });
});
