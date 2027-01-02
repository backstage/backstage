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

import { useState } from 'react';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { Alert, ButtonIcon, Tooltip, TooltipTrigger } from '@backstage/ui';
import { RiCloseLine } from '@remixicon/react';
import useLocalStorage from 'react-use/esm/useLocalStorage';
import { kubernetesReactTranslationRef } from '../../translation';

export function PodErrorAlert(props: {
  id: 'events' | 'pod-logs';
  message: string;
}) {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const [dismissed, setDismissed] = useLocalStorage<boolean>(
    `@backstage/kubernetes:pod-error-dismissed:${props.id}`,
  );
  const [dismissedId, setDismissedId] = useState<string>();
  if (dismissed || dismissedId === props.id) {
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
            onPress={() => {
              // Still hide the alert when the browser blocks storage.
              setDismissedId(props.id);
              setDismissed(true);
            }}
          />
          <Tooltip>{label}</Tooltip>
        </TooltipTrigger>
      }
    />
  );
}
