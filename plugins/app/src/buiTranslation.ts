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

import { useCallback, useEffect, useState } from 'react';
import type { BUIMessages } from '@backstage/ui';
import {
  createTranslationRef,
  type TranslationRef,
  coreApis,
  useApi,
} from '@backstage/frontend-plugin-api';

/**
 * Translation keys for Backstage UI components. Each component provides
 * its own English defaults while translations load and for missing keys,
 * including keys introduced by newer versions.
 * @public
 */
export const buiTranslationRef = createTranslationRef({
  id: 'bui',
  messages: {},
}) as TranslationRef<'bui', BUIMessages>;

export function useBuiTranslation() {
  const translationApi = useApi(coreApis.translation);
  const errorApi = useApi(coreApis.error);
  const languageApi = useApi(coreApis.appLanguage);
  // This provider wraps the entire app. Render component defaults instead
  // of suspending the root while the initial translation resource loads.
  const [snapshot, setSnapshot] = useState(() =>
    translationApi.getTranslation(buiTranslationRef),
  );
  useEffect(() => {
    let failedLanguage: string | undefined;
    const subscribe = () =>
      translationApi.translation$(buiTranslationRef).subscribe({
        next(next) {
          if (next.ready) {
            setSnapshot(next);
          }
        },
        error(cause) {
          failedLanguage = languageApi.getLanguage().language;
          errorApi.post(
            new Error(
              `Failed to load translation resource '${buiTranslationRef.id}'`,
              { cause },
            ),
          );
        },
      });
    let subscription = subscribe();
    const languageSubscription = languageApi
      .language$()
      .subscribe(({ language }) => {
        // A load error closes the stream. Reconnect only on a language change
        // and read cached translations, which the stream doesn't replay.
        if (failedLanguage !== undefined && language !== failedLanguage) {
          failedLanguage = undefined;
          subscription = subscribe();
          setSnapshot(translationApi.getTranslation(buiTranslationRef));
        }
      });
    return () => {
      subscription.unsubscribe();
      languageSubscription.unsubscribe();
    };
  }, [translationApi, errorApi, languageApi]);

  // The ref has no runtime templates to infer arguments from. BUI checks
  // the arguments at the call site, including keys newer than this app.
  const lookup = snapshot.t as (
    key: string,
    options?: {
      count?: number;
      replace: Record<string, string | number>;
    },
  ) => string;
  return useCallback(
    (
      key: string,
      defaultValue: string,
      values?: Record<string, string | number>,
    ) => {
      // The default translation API returns the key for a missing message.
      const translated = values
        ? lookup(key, {
            count: typeof values.count === 'number' ? values.count : undefined,
            replace: values,
          })
        : lookup(key);
      return translated === key ? defaultValue : translated;
    },
    [lookup],
  );
}
