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

import { ButtonIcon, Dialog } from '@backstage/ui';
import { RiCloseLine } from '@remixicon/react';
import { ReactNode } from 'react';
import { Button, Heading } from 'react-aria-components';
import styles from './ContentDialog.module.css';

/**
 * A dialog with a title and a translated close button.
 *
 * @internal
 */
export const ContentDialog = ({
  title,
  closeLabel,
  isOpen,
  onClose,
  width,
  height,
  children,
}: {
  title: ReactNode;
  closeLabel: string;
  isOpen: boolean;
  onClose: () => void;
  width: number;
  height?: string;
  children?: ReactNode;
}) => (
  <Dialog
    width={width}
    height={height}
    isOpen={isOpen}
    onOpenChange={open => !open && onClose()}
    onClick={event => event.stopPropagation()}
  >
    {/* BUI's DialogHeader has a close button with a fixed English label */}
    <div className={styles.header}>
      <Heading slot="title" className={styles.title}>
        {title}
      </Heading>
      <ButtonIcon
        variant="tertiary"
        size="medium"
        aria-label={closeLabel}
        onPress={onClose}
        icon={<RiCloseLine size={20} />}
      />
    </div>
    {children}
  </Dialog>
);

/**
 * A button without its own look that opens a dialog, with any content.
 *
 * @internal
 */
export const ContentDialogTrigger = ({
  onOpen,
  children,
}: {
  onOpen: () => void;
  children?: ReactNode;
}) => (
  <Button className={styles.trigger} onPress={onOpen}>
    {children}
  </Button>
);
