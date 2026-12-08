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

import * as tar from 'tar';

/**
 * Creates a tar archive file, and fails if any of the files can't be read.
 *
 * By default, files that can't be read are only warnings, which would leave
 * them out of the archive.
 */
export async function createTarArchive(
  options: Omit<tar.CreateOptions, 'onwarn'> & { file: string },
  files: string[],
): Promise<void> {
  let error: unknown;
  await tar.create(
    {
      ...options,
      onwarn: (code, message, warnData) => {
        if (code === 'TAR_ENTRY_ERROR') {
          error ??= warnData instanceof Error ? warnData : new Error(message);
        }
      },
    },
    files,
  );
  if (error) {
    throw error;
  }
}
