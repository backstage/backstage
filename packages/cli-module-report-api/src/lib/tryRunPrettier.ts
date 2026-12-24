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

import { targetPaths } from '@backstage/cli-common';
import type { Config } from 'prettier';
import { findProjectTool } from './projectTools';

/**
 * Loads prettier from the project root, or returns `undefined` if the project
 * does not have prettier installed.
 */
function loadProjectPrettier(): typeof import('prettier') | undefined {
  return findProjectTool('prettier')?.require<typeof import('prettier')>(
    'prettier',
  );
}

/**
 * Tries to run prettier asynchronously, with Prettier v2 or v3.
 * @param content - The content to format.
 * @param extraConfig - Additional prettier config options (defaults to markdown parser). Providing a filepath is recommended for proper config resolution.
 * @returns A promise that resolves to the formatted content or the original content if the formatting fails.
 * @internal
 */
export async function tryRunPrettierAsync(
  content: string,
  extraConfig: Config = { parser: 'markdown' },
): Promise<string> {
  const prettier = loadProjectPrettier();
  if (!prettier) {
    return content;
  }
  try {
    // Filepath for proper config resolution
    const filepath =
      extraConfig.filepath ??
      `${targetPaths.installationRootDir}/should-not-be-ignored.any`;
    const config =
      (await prettier.resolveConfig(filepath, { editorconfig: true })) ?? {};
    const formattedContent = prettier.format(content, {
      ...config,
      ...extraConfig,
    });
    // XXX: Remove once only v3 is supported
    if (typeof formattedContent === 'string') {
      return Promise.resolve(formattedContent);
    }
    return formattedContent;
  } catch (e) {
    return Promise.resolve(content);
  }
}
