/*
 * Copyright 2024 The Backstage Authors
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

import { Button, DialogBody } from '@backstage/ui';
import { ReactElement, ReactNode, useState } from 'react';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../translation';
import { ContentDialog } from '../ContentDialog';

export interface KubernetesDialogProps {
  buttonAriaLabel: string;
  buttonIcon: ReactElement;
  buttonText: string;
  children?: ReactNode;
  disabled?: boolean;
  title: string;
}

/**
 * Dialog component for use in the Kubernetes plugin
 */
export const KubernetesDialog = ({
  buttonAriaLabel,
  buttonIcon,
  buttonText,
  children,
  disabled,
  title,
}: KubernetesDialogProps) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);

  const [open, setOpen] = useState(false);
  const openDialog = () => {
    setOpen(true);
  };
  const closeDialog = () => {
    setOpen(false);
  };

  return (
    <>
      <ContentDialog
        width={1920}
        title={title}
        closeLabel={t('kubernetesDialog.closeAriaLabel')}
        height="100%"
        isOpen={open}
        onClose={closeDialog}
      >
        <DialogBody>{children}</DialogBody>
      </ContentDialog>
      <Button
        variant="secondary"
        size="medium"
        aria-label={buttonAriaLabel}
        isDisabled={disabled}
        onPress={openDialog}
        iconStart={buttonIcon}
      >
        {buttonText}
      </Button>
    </>
  );
};
