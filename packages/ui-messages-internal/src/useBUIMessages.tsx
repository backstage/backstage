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

import { useCallback, useContext, useMemo, type ReactNode } from 'react';
import {
  createVersionedContext,
  createVersionedValueMap,
} from '@backstage/version-bridge';

type Message = string | { one: string; other: string };
type Values = Record<string, string | number>;
type Translate = (key: string, defaultValue: string, values?: Values) => string;

type Variables<S> = S extends `${string}{{${infer Name}}}${infer Rest}`
  ? Name | Variables<Rest>
  : never;

type MessageArgs<M extends Message> = M extends string
  ? [Variables<M>] extends [never]
    ? []
    : [values: Record<Variables<M>, string | number>]
  : M extends { one: string; other: string }
  ? [
      values: { count: number } & Record<
        Variables<M['one'] | M['other']>,
        string | number
      >,
    ]
  : never;

export type MessageFunction<Messages extends Record<string, Message>> = <
  Key extends keyof Messages & string,
>(
  key: Key,
  ...args: MessageArgs<Messages[Key]>
) => string;

const MessagesContext = createVersionedContext<{ 1: Translate }>(
  'bui.messages',
);

// Resolve the host hook once per provider, including for large collections.
export function BUIMessagesProvider({
  useTranslation,
  children,
}: {
  useTranslation: () => Translate;
  children: ReactNode;
}) {
  const translate = useTranslation();
  const value = useMemo(
    () => createVersionedValueMap({ 1: translate }),
    [translate],
  );
  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
}

// Only the fallback is English. The host chooses the translated plural form.
export function formatDefault(message: Message, values?: Values): string {
  let template = message;
  if (typeof template !== 'string') {
    template = values?.count === 1 ? template.one : template.other;
  }
  return values
    ? template.replace(/{{(\w+)}}/g, (_, name) => String(values[name]))
    : template;
}

export function useBUIMessages<
  Messages extends Record<string, Message>,
>(group: { id: string; messages: Messages }): MessageFunction<Messages> {
  const translate = useContext(MessagesContext)?.atVersion(1);
  return useCallback(
    (key: keyof Messages & string, values?: Values) => {
      const fallback = formatDefault(group.messages[key], values);
      return translate?.(`${group.id}.${key}`, fallback, values) ?? fallback;
    },
    [group, translate],
  );
}
