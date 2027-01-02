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

export * from './messages';
export {
  type MessageFunction,
  useBUIMessages,
  BUIMessagesProvider,
} from './useBUIMessages';

type MessageEntry<Key extends string, Value> = Value extends string
  ? [Key, Value]
  : {
      [Form in keyof Value & string]: [`${Key}_${Form}`, Value[Form]];
    }[keyof Value & string];

type MessageEntries<Group> = Group extends {
  id: infer Id extends string;
  messages: infer Messages;
}
  ? {
      [Key in keyof Messages & string]: MessageEntry<
        `${Id}.${Key}`,
        Messages[Key]
      >;
    }[keyof Messages & string]
  : never;

type Catalog = typeof import('./messages');

type EnglishMessages = {
  [Entry in MessageEntries<Catalog[keyof Catalog]> as Entry[0]]: Entry[1];
};

// Other languages can supply additional plural forms, but a raw JSON
// translation file only needs the keys exported from the English catalog.
type AdditionalPluralForms = {
  [Key in keyof EnglishMessages as Key extends `${infer Base}_one`
    ? `${Base}_${'zero' | 'two' | 'few' | 'many'}`
    : never]?: string;
};

/**
 * Built-in Backstage UI messages keyed by component and message name.
 * Plural forms beyond the English `one` and `other` are optional.
 * @public
 */
export type BUIMessages = EnglishMessages & AdditionalPluralForms;
