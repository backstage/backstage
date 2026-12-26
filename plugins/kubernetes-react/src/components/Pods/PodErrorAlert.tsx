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

import { useMemo } from 'react';
import { storageApiRef, useApi } from '@backstage/core-plugin-api';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { Alert, ButtonIcon, Tooltip, TooltipTrigger } from '@backstage/ui';
import { RiCloseLine } from '@remixicon/react';
import useObservable from 'react-use/esm/useObservable';
import { kubernetesReactTranslationRef } from '../../translation';

function useBannerDismissal(id: string) {
  const storage = useApi(storageApiRef);
  // Keep the storage location used by DismissableBanner.
  const store = useMemo(() => storage.forBucket('notifications'), [storage]);
  const dismissed = useObservable(
    useMemo(() => store.observe$<string[]>('dismissedBanners'), [store]),
    store.snapshot<string[]>('dismissedBanners'),
  );
  const ids = dismissed.value ?? [];
  return {
    visible: dismissed.presence !== 'unknown' && !ids.includes(id),
    dismiss: () => {
      const snapshot = store.snapshot<string[]>('dismissedBanners');
      const current =
        snapshot.presence === 'unknown' ? ids : snapshot.value ?? [];
      if (!current.includes(id)) {
        void store.set('dismissedBanners', [...current, id]);
      }
    },
  };
}

export function PodErrorAlert(props: {
  id: 'events' | 'pod-logs';
  message: string;
}) {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const { visible, dismiss } = useBannerDismissal(props.id);
  if (!visible) {
    return null;
  }

  const label = t('podErrorAlert.dismiss');
  return (
    <Alert
      role="alert"
      status="danger"
      icon
      mb="2"
      description={props.message}
      customActions={
        <TooltipTrigger>
          <ButtonIcon
            aria-label={label}
            variant="tertiary"
            size="small"
            icon={<RiCloseLine />}
            onPress={dismiss}
          />
          <Tooltip>{label}</Tooltip>
        </TooltipTrigger>
      }
    />
  );
}
