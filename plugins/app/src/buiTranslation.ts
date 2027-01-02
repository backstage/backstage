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
  messages: {} as BUIMessages,
});

export function useBuiTranslation() {
  const translationApi = useApi(coreApis.translation);
  const errorApi = useApi(coreApis.error);
  // This provider wraps the entire app. Render component defaults instead
  // of suspending the root while the initial translation resource loads.
  const [snapshot, setSnapshot] = useState(() =>
    translationApi.getTranslation(buiTranslationRef),
  );
  useEffect(() => {
    const subscription = translationApi
      .translation$(buiTranslationRef)
      .subscribe({
        next(next) {
          if (next.ready) {
            setSnapshot(next);
          }
        },
        error(cause) {
          errorApi.post(
            new Error(
              `Failed to load translation resource '${buiTranslationRef.id}'`,
              { cause },
            ),
          );
        },
      });
    return () => subscription.unsubscribe();
  }, [translationApi, errorApi]);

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
