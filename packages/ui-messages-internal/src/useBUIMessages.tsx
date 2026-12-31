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

import { useContext, useMemo, type ReactNode } from 'react';
import {
  createVersionedContext,
  createVersionedValueMap,
} from '@backstage/version-bridge';

type Translate = (key: string, defaultValue: string) => string;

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

export function useBUIMessages<Key extends string>(group: {
  id: string;
  messages: Record<Key, string>;
}): Record<Key, string> {
  const translate = useContext(MessagesContext)?.atVersion(1);
  return useMemo(() => {
    if (!translate) {
      return group.messages;
    }
    const result = { ...group.messages };
    for (const key of Object.keys(result) as Key[]) {
      result[key] = translate(`${group.id}.${key}`, group.messages[key]);
    }
    return result;
  }, [group, translate]);
}
