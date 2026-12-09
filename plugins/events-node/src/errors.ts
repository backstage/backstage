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
import { CustomErrorBase } from '@backstage/errors';

/**
 * The body parser does not support the charset of the request.
 *
 * @public
 */
export class UnsupportedCharsetError extends CustomErrorBase {
  name = 'UnsupportedCharsetError' as const;
  statusCode = 415 as const;

  constructor(charset: string) {
    super(`Unsupported charset: ${charset}`);
  }
}

/**
 * The body parser does not support the media type of the request.
 *
 * @public
 */
export class UnsupportedMediaTypeError extends CustomErrorBase {
  name = 'UnsupportedMediaTypeError' as const;
  statusCode = 415 as const;

  constructor(mediaType?: string) {
    super(
      `Unsupported media type: ${
        mediaType ?? 'unknown'
      }. You need to provide a custom body parser for this media type using the EventsExtensionPoint.`,
    );
  }
}
