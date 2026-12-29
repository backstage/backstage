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
 * Resolves messages that need no formatting values as a group. Returns
 * undefined until the initial group is ready, then retains the previous
 * messages while switching languages. Undefined entries keep their positions.
 *
 * @public
 */
export function useTranslationRefTuples(
  tuples: readonly (TranslationRefTuple<undefined> | undefined)[],
): readonly (string | undefined)[] | undefined {
  const options = {
    translationApi: useApi(coreApis.translation),
    languageApi: useApi(coreApis.appLanguage),
    errorApi: useApi(coreApis.error),
    selections: tuples,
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
  return useSyncExternalStore(source.subscribe, source.getSnapshot);
}
