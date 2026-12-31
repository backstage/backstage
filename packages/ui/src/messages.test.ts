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

import type * as catalog from '@internal/ui-messages';
import type { BUIMessages } from './messages';

type Plural = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

type MessageKeys<Group> = Group extends {
  id: infer Id extends string;
  messages: infer Messages;
}
  ? {
      [Key in keyof Messages & string]: Messages[Key] extends string
        ? `${Id}.${Key}`
        : `${Id}.${Key}_${Plural}`;
    }[keyof Messages & string]
  : never;

type InternalKeys = MessageKeys<(typeof catalog)[keyof typeof catalog]>;

// Consumers of the public declarations cannot resolve private workspace imports.
it('keeps the public keys in sync with all internal message groups', () => {
  const keysMatch: [InternalKeys, keyof BUIMessages] extends [
    keyof BUIMessages,
    InternalKeys,
  ]
    ? true
    : false = true;
  expect(keysMatch).toBe(true);
});
