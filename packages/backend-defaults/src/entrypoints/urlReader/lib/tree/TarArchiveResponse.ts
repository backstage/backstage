/*
 * Copyright 2020 The Backstage Authors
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
  isChildPath,
  UrlReaderServiceReadTreeResponse,
  UrlReaderServiceReadTreeResponseDirOptions,
  UrlReaderServiceReadTreeResponseFile,
} from '@backstage/backend-plugin-api';
import fs from 'fs-extra';
import platformPath from 'node:path';
import { Readable } from 'node:stream';
import * as tar from 'tar';
import { stripFirstDirectoryFromPath } from './util';

/**
 * Wraps a tar archive stream into a tree response reader.
 */
export class TarArchiveResponse implements UrlReaderServiceReadTreeResponse {
  private read = false;
  private readonly stream: Readable;
  private readonly subPath: string;
  private readonly workDir: string;
  public readonly etag: string;
  private readonly filter?: (path: string, info: { size: number }) => boolean;
  private readonly stripFirstDirectory: boolean;

  constructor(
    stream: Readable,
    subPath: string,
    workDir: string,
    etag: string,
    filter?: (path: string, info: { size: number }) => boolean,
    stripFirstDirectory: boolean = true,
  ) {
    this.stream = stream;
    this.subPath = subPath;
    this.workDir = workDir;
    this.etag = etag;
    this.filter = filter;
    this.stripFirstDirectory = stripFirstDirectory;
    if (subPath) {
      if (!subPath.endsWith('/')) {
        this.subPath += '/';
      }
      if (subPath.startsWith('/')) {
        throw new TypeError(
          `TarArchiveResponse subPath must not start with a /, got '${subPath}'`,
        );
      }
    }

    this.etag = etag;
  }

  // Make sure the input stream is only read once
  private onlyOnce() {
    if (this.read) {
      throw new Error('Response has already been read');
    }
    this.read = true;
  }

  async files(): Promise<UrlReaderServiceReadTreeResponseFile[]> {
    this.onlyOnce();

    const files = Array<UrlReaderServiceReadTreeResponseFile>();

    // Entries whose body is not read are skipped when moving to the next one
    for await (const entry of tar.entries(this.stream)) {
      if (entry.type === 'Directory') {
        continue;
      }

      // File path relative to the root extracted directory. Will remove the
      // top level dir name from the path since its name is hard to predetermine.
      const relativePath = this.stripFirstDirectory
        ? stripFirstDirectoryFromPath(entry.path)
        : entry.path;

      if (this.subPath) {
        if (!relativePath.startsWith(this.subPath)) {
          continue;
        }
      }

      const path = relativePath.slice(this.subPath.length);
      if (this.filter) {
        if (!this.filter(path, { size: entry.size })) {
          continue;
        }
      }

      // The body must be read before moving on to the next entry
      const content = Buffer.from(await entry.bytes());

      files.push({
        path,
        content: async () => content,
      });
    }

    return files;
  }

  async archive(): Promise<Readable> {
    if (!this.subPath) {
      this.onlyOnce();

      return this.stream;
    }

    // TODO(Rugvip): method for repacking a tar with a subpath is to simply extract into a
    //               tmp dir and recreate the archive. Would be nicer to stream things instead.
    const tmpDir = await this.dir();

    try {
      const data = await new Response(
        tar.create({ cwd: tmpDir }, ['']),
      ).arrayBuffer();
      return Readable.from(Buffer.from(data));
    } finally {
      await fs.remove(tmpDir);
    }
  }

  async dir(
    options?: UrlReaderServiceReadTreeResponseDirOptions,
  ): Promise<string> {
    this.onlyOnce();

    const dir =
      options?.targetDir ??
      (await fs.mkdtemp(platformPath.join(this.workDir, 'backstage-')));

    // Equivalent of tar --strip-components=N
    // When no subPath is given, remove just 1 top level directory
    let strip = this.subPath ? this.subPath.split('/').length : 1;
    if (!this.stripFirstDirectory) {
      strip--;
    }

    let filterError: Error | undefined = undefined;
    await tar.extract({
      input: this.stream,
      strip,
      cwd: dir,
      filter: (path, entry) => {
        // Filter errors will short-circuit the rest of the filtering and then throw
        if (filterError) {
          return false;
        }

        // Block symlinks/hardlinks that escape the extraction directory
        if (
          (entry.type === 'SymbolicLink' || entry.type === 'Link') &&
          entry.linkpath
        ) {
          const strippedPath = path.split('/').slice(strip).join('/');
          const linkDir = platformPath.dirname(
            platformPath.join(dir, strippedPath),
          );
          const targetPath = platformPath.resolve(linkDir, entry.linkpath);
          if (!isChildPath(dir, targetPath)) {
            return false;
          }
        }

        // File path relative to the root extracted directory. Will remove the
        // top level dir name from the path since its name is hard to predetermine.
        const relativePath = this.stripFirstDirectory
          ? stripFirstDirectoryFromPath(path)
          : path;
        if (this.subPath && !relativePath.startsWith(this.subPath)) {
          return false;
        }
        if (this.filter) {
          const innerPath = path.split('/').slice(strip).join('/');
          try {
            return this.filter(innerPath, { size: entry.size });
          } catch (error) {
            filterError = error;
            return false;
          }
        }
        return true;
      },
    });

    if (filterError) {
      // If the dir was provided we don't want to remove it, but if it wasn't it means
      // we created a temporary directory and we should remove it.
      if (!options?.targetDir) {
        await fs.remove(dir).catch(() => {});
      }
      throw filterError;
    }

    return dir;
  }
}
