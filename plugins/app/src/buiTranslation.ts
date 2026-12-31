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

import { useCallback } from 'react';
import type { BUIMessages } from '@backstage/ui';
import {
  createTranslationRef,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';

/**
 * Translation keys for Backstage UI components. Each component provides
 * its own English defaults, including for keys introduced by newer versions.
 * @public
 */
export const buiTranslationRef = createTranslationRef({
  id: 'bui',
  messages: {} as BUIMessages,
});

export function useBuiTranslation() {
  const { t } = useTranslationRef(buiTranslationRef);
  return useCallback(
    (key: string, defaultValue: string) => {
      // The default translation API returns the key for a missing message.
      // Components can request keys newer than this app's type-only catalog.
      const translated = t(key as keyof BUIMessages);
      return translated === key ? defaultValue : translated;
    },
    [t],
  );
}
