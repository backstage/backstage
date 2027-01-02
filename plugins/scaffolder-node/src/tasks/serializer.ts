/*
 * Copyright 2021 The Backstage Authors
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
 * Serializes provided path into tar archive
 *
 * @alpha
 */
export const serializeWorkspace = async (opts: {
  path: string;
}): Promise<{ contents: Buffer }> => {
  // Files that can't be read are only warnings by default, which would let a
  // missing workspace become an empty archive that replaces the saved one
  let error: unknown;
  const data = await new Response(
    tar.create(
      {
        cwd: opts.path,
        onwarn: (code, message, warnData) => {
          if (code === 'TAR_ENTRY_ERROR') {
            error ??= warnData instanceof Error ? warnData : new Error(message);
          }
        },
      },
      [''],
    ),
  ).arrayBuffer();
  if (error) {
    throw error;
  }
  return { contents: Buffer.from(data) };
};

/**
 * Rehydrates the provided buffer of tar archive into the provide destination path
 *
 * @alpha
 */
export const restoreWorkspace = async (opts: {
  path: string;
  buffer?: Buffer;
}): Promise<void> => {
  const { buffer, path } = opts;
  if (buffer) {
    await tar.extract({ input: buffer, cwd: path });
  }
};
