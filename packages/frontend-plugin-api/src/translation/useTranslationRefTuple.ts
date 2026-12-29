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

import { useState, useSyncExternalStore } from 'react';
import { coreApis, useApi } from '../apis';
import { TranslationRefTuple } from './TranslationRef';
import { createTranslatedMessagesSource } from './createTranslatedMessagesSource';

/**
 * Resolves a message that needs no formatting values. Suspends until the
 * initial translation is ready and retains the previous message while
 * switching languages.
 *
 * @public
 */
export function useTranslationRefTuple(
  tuple: TranslationRefTuple<undefined>,
): string {
  const { source, values } = useTranslationSource([tuple]);
  if (!values) {
    // Suspended renders don't commit, so subscribe until React can retry.
    throw new Promise<void>(resolve => {
      const unsubscribe = source.subscribe(() => {
        if (source.getSnapshot()) {
          unsubscribe();
          resolve();
        }
      });
    });
  }
  return values[0]!;
}

/**
 * Resolves messages that need no formatting values as a group. Returns
 * undefined until the initial group is ready, then retains the previous
 * messages while switching languages. Undefined entries keep their positions.
 *
 * @public
 */
export function useTranslationRefTuples(
  tuples: readonly (TranslationRefTuple<undefined> | undefined)[],
): readonly (string | undefined)[] | undefined {
  return useTranslationSource(tuples).values;
}

function useTranslationSource(
  selections: readonly (TranslationRefTuple<undefined> | undefined)[],
) {
  const options = {
    translationApi: useApi(coreApis.translation),
    languageApi: useApi(coreApis.appLanguage),
    errorApi: useApi(coreApis.error),
    selections,
  };
  const [previousSource, setSource] = useState(() =>
    createTranslatedMessagesSource(options),
  );
  const source = previousSource.matches(options)
    ? previousSource
    : createTranslatedMessagesSource(
        options,
        previousSource.getRetainedState(),
      );
  if (source !== previousSource) {
    setSource(source);
  }
  const values = useSyncExternalStore(source.subscribe, source.getSnapshot);
  return { source, values };
}
