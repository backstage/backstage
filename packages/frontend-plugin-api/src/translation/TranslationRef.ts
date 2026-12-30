/*
 * Copyright 2023 The Backstage Authors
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
  createTranslationResource,
  TranslationResource,
} from './TranslationResource';

import {
  TranslationMessageKey,
  TranslationTupleOptions,
} from '../apis/definitions/TranslationApi';

/** @public */
export interface TranslationRef<
  TId extends string = string,
  TMessages extends { [key in string]: string } = { [key in string]: string },
> {
  /** Selects a message key, checked against this ref's declared messages. */
  <TKey extends TranslationMessageKey<TMessages>>(
    key: TKey,
  ): TranslationRefTuple<TranslationTupleOptions<TMessages, TKey>>;

  $$type: '@backstage/TranslationRef';

  id: TId;

  T: TMessages;
}

/**
 * A message selected from a translation ref.
 *
 * Created by calling a translation ref with one of its declared message keys.
 * The options type defaults to `unknown`, accepting selections with any required
 * formatting values. Use `TranslationRefTuple<undefined>` for messages that do
 * not require formatting values.
 * @public
 */
export interface TranslationRefTuple<TOptions = unknown> {
  /** The ref that owns the selected message; its catalog is erased from the tuple. */
  readonly ref: TranslationRef;
  /** The selected message key. */
  readonly key: string;
  /**
   * Overrides the message when English (`en`) is selected. Other languages
   * use their usual fallbacks, even when falling back to English.
   */
  readonly defaultLanguageOverride?: string;
  /** For type inference only; undefined when no formatting values are required. Must not be accessed at runtime. */
  readonly T: TOptions;
}

/** @internal */
type AnyMessages = { [key in string]: string };

/** @ignore */
type AnyNestedMessages = { [key in string]: AnyNestedMessages | string };

/**
 * Flattens a nested message declaration into a flat object with dot-separated keys.
 *
 * @ignore
 */
type FlattenedMessages<TMessages extends AnyNestedMessages> =
  // Flatten out object keys into a union structure of objects, e.g. { a: 'a', b: 'b' } -> { a: 'a' } | { b: 'b' }
  // Any nested object will be flattened into the individual unions, e.g. { a: 'a', b: { x: 'x', y: 'y' } } -> { a: 'a' } | { 'b.x': 'x', 'b.y': 'y' }
  // We create this structure by first nesting the desired union types into the original object, and
  // then extract them by indexing with `keyof TMessages` to form the union.
  // Throughout this the objects are wrapped up in a function parameter, which allows us to have the
  // final step of flipping this unions around to an intersection by inferring the function parameter.
  {
    [TKey in keyof TMessages]: (
      _: TMessages[TKey] extends string
        ? { [_ in TKey]: TMessages[TKey] } // String values are leaf nodes, passed through with the same key
        : TMessages[TKey] extends AnyNestedMessages
        ? FlattenedMessages<TMessages[TKey]> extends infer TNested // Recurse into nested messages, "local variable" for the result
          ? {
              [TNestedKey in keyof TNested as `${TKey & string}.${TNestedKey &
                string}`]: TNested[TNestedKey];
            }
          : never
        : never, // Unreachable: TMessages[TKey] is always string or AnyNestedMessages
    ) => void;
    // The `[keyof TMessages]` extracts the object values union from our flattened structure, still wrapped up in function parameters.
    // The `extends (_: infer TIntersection) => void` flips the union to an intersection, at which point we have the correct type.
  }[keyof TMessages] extends (_: infer TIntersection) => void
    ? // This object mapping just expands similar to the Expand<> utility type, providing nicer type hints
      {
        readonly [TExpandKey in keyof TIntersection]: TIntersection[TExpandKey];
      }
    : never;

/** @internal */
export interface InternalTranslationRef<
  TId extends string = string,
  TMessages extends { [key in string]: string } = { [key in string]: string },
> extends TranslationRef<TId, TMessages> {
  version: 'v1';

  getDefaultMessages(): AnyMessages;

  getDefaultResource(): TranslationResource | undefined;
}

/** @public */
export interface TranslationRefOptions<
  TId extends string,
  TNestedMessages extends AnyNestedMessages,
  TTranslations extends {
    [language in string]: () => Promise<{
      default: {
        [key in keyof FlattenedMessages<TNestedMessages>]: string | null;
      };
    }>;
  },
> {
  id: TId;
  messages: TNestedMessages;
  translations?: TTranslations;
}

function flattenMessages(nested: AnyNestedMessages): AnyMessages {
  const entries = new Array<[string, string]>();

  function visit(obj: AnyNestedMessages, prefix: string): void {
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        entries.push([prefix + key, value]);
      } else {
        visit(value, `${prefix}${key}.`);
      }
    }
  }

  visit(nested, '');

  return Object.fromEntries(entries);
}

/** @public */
export function createTranslationRef<
  TId extends string,
  const TNestedMessages extends AnyNestedMessages,
  TTranslations extends {
    [language in string]: () => Promise<{
      default: {
        [key in keyof FlattenedMessages<TNestedMessages>]: string | null;
      };
    }>;
  },
>(
  config: TranslationRefOptions<TId, TNestedMessages, TTranslations>,
): TranslationRef<TId, FlattenedMessages<TNestedMessages>> {
  const messages = flattenMessages(config.messages);
  let resource: TranslationResource | undefined;
  const ref: InternalTranslationRef<
    TId,
    FlattenedMessages<TNestedMessages>
  > = Object.assign(
    <TKey extends TranslationMessageKey<FlattenedMessages<TNestedMessages>>>(
      key: TKey,
    ) =>
      ({
        ref: ref as unknown as TranslationRef,
        key,
      } as unknown as TranslationRefTuple<
        TranslationTupleOptions<FlattenedMessages<TNestedMessages>, TKey>
      >),
    {
      $$type: '@backstage/TranslationRef' as const,
      version: 'v1' as const,
      id: config.id,
      T: undefined as unknown as FlattenedMessages<TNestedMessages>,
      getDefaultMessages: () => messages,
      getDefaultResource: () => resource,
      toString: () => `TranslationRef{id=${ref.id}}`,
    },
  );
  Object.defineProperties(ref, {
    id: { writable: false },
    T: {
      get() {
        throw new Error('Not implemented');
      },
      enumerable: false,
    },
  });
  if (config.translations) {
    resource = createTranslationResource({
      ref,
      translations: config.translations as any,
    });
  }
  return ref;
}

/** @internal */
export function toInternalTranslationRef<
  TId extends string,
  TMessages extends AnyMessages,
>(ref: TranslationRef<TId, TMessages>): InternalTranslationRef<TId, TMessages> {
  const r = ref as InternalTranslationRef<TId, TMessages>;
  if (r.$$type !== '@backstage/TranslationRef') {
    throw new Error(`Invalid translation ref, bad type '${r.$$type}'`);
  }
  if (r.version !== 'v1') {
    throw new Error(`Invalid translation ref, bad version '${r.version}'`);
  }
  return r;
}
