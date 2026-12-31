/*
 * Copyright 2022 The Backstage Authors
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

import { PassThrough, Readable } from 'node:stream';
import { ReadableStream as WebReadableStream } from 'node:stream/web';
import type { Response as NodeFetchResponse } from 'node-fetch';

/**
 * Drains the body of a node-fetch response that is about to be discarded,
 * since the underlying connection is otherwise never released if the body is
 * large. The error listener keeps a connection that drops mid-drain from
 * surfacing as an uncaught exception.
 */
export function drainResponseBody(response: NodeFetchResponse): void {
  response.body.on('error', () => {}).resume();
}

export function hasDotPathSegments(name: string): boolean {
  return name.split(/[/\\]/).some(segment => {
    try {
      const decoded = decodeURIComponent(segment);
      return decoded === '..' || decoded === '.';
    } catch {
      return false;
    }
  });
}

export function isUrlPathWithoutDotSegments(url: string): boolean {
  const authoritySeparator = url.indexOf('://');
  if (authoritySeparator === -1) {
    return false;
  }

  const urlRemainder = url.slice(authoritySeparator + 3);
  const pathStart = urlRemainder.search(/[\\/]/);
  const suffixStart = urlRemainder.search(/[?#]/);
  let rawPathname = '';
  if (pathStart !== -1 && (suffixStart === -1 || pathStart < suffixStart)) {
    rawPathname = urlRemainder.slice(pathStart).split(/[?#]/, 1)[0];
  }

  try {
    return !decodeURIComponent(rawPathname)
      .split(/[\\/]/)
      .some(segment => segment === '.' || segment === '..');
  } catch {
    return false;
  }
}

export function parseLastModified(
  value: string | null | undefined,
): Date | undefined {
  if (!value) {
    return undefined;
  }

  try {
    const result = new Date(value);
    result.toISOString(); // triggers exception if input was invalid
    return result;
  } catch {
    return undefined;
  }
}

export function responseToReadable(response: Response): Readable {
  return response.body
    ? Readable.from(toWeb(response.body))
    : new PassThrough().end();
}

// The NodeJS ReadableStream is that fetch returns is super basic and not even
// iterable. This function converts it to the smarter, iterable stream/web
// variant instead.
function toWeb(
  responseBody: ReadableStream<Uint8Array>,
): WebReadableStream<Uint8Array> {
  const reader = responseBody.getReader();
  return new WebReadableStream({
    async pull(controller) {
      const { value, done } = await reader.read();
      if (value) {
        controller.enqueue(value);
      }
      if (done) {
        controller.close();
      }
    },
  });
}
