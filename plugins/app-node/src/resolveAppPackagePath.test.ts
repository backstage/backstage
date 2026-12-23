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

import { overridePackagePathResolution } from '@backstage/backend-plugin-api/testUtils';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';
import { resolveAppPackagePath } from './resolveAppPackagePath';

// Package names that are not installed anywhere in this repository
const appPackageName = 'resolve-app-package-path-test-app';
const missingAppPackageName = 'resolve-app-package-path-missing-app';

describe('resolveAppPackagePath', () => {
  const mockDir = createMockDirectory({
    content: {
      'project/packages/app/package.json': JSON.stringify({
        name: appPackageName,
      }),
      // The link that a root dependency on the app package creates
      [`project/node_modules/${appPackageName}`]: ({ symlink }) =>
        symlink('../packages/app'),
      'project/packages/backend/package.json': '{}',
      'project/pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      // An installation in a subdirectory of a pnpm workspace
      'workspace/backstage/packages/app/package.json': JSON.stringify({
        name: appPackageName,
      }),
      [`workspace/backstage/node_modules/${appPackageName}`]: ({ symlink }) =>
        symlink('../packages/app'),
      // The workspace root links an app package of its own
      'workspace/packages/app/package.json': JSON.stringify({
        name: appPackageName,
      }),
      [`workspace/node_modules/${appPackageName}`]: ({ symlink }) =>
        symlink('../packages/app'),
      // An installation in a subdirectory without a link of its own
      'workspace/unlinked/packages/backend/package.json': '{}',
    },
  });
  const rootDir = mockDir.resolve('project');
  const backendDir = mockDir.resolve('project/packages/backend');
  const appDir = fs.realpathSync(mockDir.resolve('project/packages/app'));

  let targetPathsOverride: { restore(): void };

  beforeEach(() => {
    targetPathsOverride = overrideTargetPaths({
      dir: backendDir,
      rootDir,
      workspaceRootDir: rootDir,
    });
  });

  afterEach(() => {
    targetPathsOverride.restore();
  });

  it('uses the regular package path resolution first', () => {
    const override = overridePackagePathResolution({
      packageName: appPackageName,
      path: '/mocked/app',
    });
    try {
      expect(resolveAppPackagePath(appPackageName, 'dist')).toBe(
        resolvePath('/mocked/app', 'dist'),
      );
    } finally {
      override.restore();
    }
  });

  it('does not hide errors other than a missing package', () => {
    const override = overridePackagePathResolution({
      packageName: appPackageName,
      paths: {
        dist: () => {
          throw new Error('Unexpected failure');
        },
      },
    });
    try {
      expect(() => resolveAppPackagePath(appPackageName, 'dist')).toThrow(
        'Unexpected failure',
      );
    } finally {
      override.restore();
    }
  });

  it('falls back to the node_modules of the workspace root when the regular resolution fails', () => {
    expect(resolveAppPackagePath(appPackageName, 'dist')).toBe(
      resolvePath(appDir, 'dist'),
    );
    expect(resolveAppPackagePath(appPackageName)).toBe(appDir);
  });

  it('checks the node_modules of the installation root before those of the workspace root', () => {
    const installationRootDir = mockDir.resolve('workspace/backstage');
    targetPathsOverride.restore();
    targetPathsOverride = overrideTargetPaths({
      dir: resolvePath(installationRootDir, 'packages/backend'),
      workspaceRootDir: mockDir.resolve('workspace'),
      installationRootDir,
    });
    expect(resolveAppPackagePath(appPackageName, 'dist')).toBe(
      resolvePath(
        fs.realpathSync(resolvePath(installationRootDir, 'packages/app')),
        'dist',
      ),
    );
  });

  it('falls back to the node_modules of the workspace root when the installation root has no link', () => {
    const installationRootDir = mockDir.resolve('workspace/unlinked');
    targetPathsOverride.restore();
    targetPathsOverride = overrideTargetPaths({
      dir: resolvePath(installationRootDir, 'packages/backend'),
      workspaceRootDir: mockDir.resolve('workspace'),
      installationRootDir,
    });
    expect(resolveAppPackagePath(appPackageName, 'dist')).toBe(
      resolvePath(
        fs.realpathSync(mockDir.resolve('workspace/packages/app')),
        'dist',
      ),
    );
  });

  it('throws the original error when the fallback does not find the app package either', () => {
    expect(() => resolveAppPackagePath(missingAppPackageName, 'dist')).toThrow(
      expect.objectContaining({
        code: 'MODULE_NOT_FOUND',
        message: expect.stringContaining(
          `The app package was also not found in ${resolvePath(
            rootDir,
            'node_modules',
          )}`,
        ),
      }),
    );
  });
});
