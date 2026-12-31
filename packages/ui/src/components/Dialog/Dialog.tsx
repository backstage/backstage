/*
 * Copyright 2025 The Backstage Authors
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

import { useBUIMessages, dialogMessages } from '@internal/ui-messages';
import { forwardRef } from 'react';
import {
  Dialog as RADialog,
  DialogTrigger as RADialogTrigger,
  Modal,
  ModalOverlay,
  Heading,
} from 'react-aria-components';
import type {
  DialogTriggerProps,
  DialogHeaderProps,
  DialogProps,
  DialogBodyProps,
  DialogFooterProps,
} from './types';
import { RiCloseLine } from '@remixicon/react';
import { Button } from '../Button';
import { useDefinition } from '../../hooks/useDefinition';
import {
  DialogDefinition,
  DialogHeaderDefinition,
  DialogBodyDefinition,
  DialogFooterDefinition,
} from './definition';
import { Box } from '../Box';
import { BgReset } from '../../hooks/useBg';
import { Flex } from '../Flex';

/**
 * A wrapper that connects a trigger element to a Dialog, controlling its open and close state.
 *
 * @public
 */
export const DialogTrigger = (props: DialogTriggerProps) => {
  return <RADialogTrigger {...props} />;
};

/**
 * A modal overlay that presents content requiring user interaction or acknowledgment, dismissible by clicking outside or pressing Escape.
 *
 * @public
 */
export const Dialog = forwardRef<React.ElementRef<typeof Modal>, DialogProps>(
  (props, ref) => {
    const { ownProps, restProps } = useDefinition(DialogDefinition, props, {
      classNameTarget: 'container',
    });
    const { classes, children, width, height, style } = ownProps;

    return (
      <ModalOverlay
        className={classes.root}
        isDismissable
        isKeyboardDismissDisabled={false}
        {...restProps}
      >
        <Modal
          ref={ref}
          className={classes.container}
          style={{
            ['--bui-dialog-min-width' as keyof React.CSSProperties]:
              typeof width === 'number' ? `${width}px` : width || '400px',
            ...(height
              ? {
                  ['--bui-dialog-height' as keyof React.CSSProperties]:
                    typeof height === 'number' ? `${height}px` : height,
                }
              : {}),
            ...style,
          }}
        >
          <RADialog className={classes.inner}>
            <BgReset>
              <Box bg="neutral" className={classes.content}>
                {children}
              </Box>
            </BgReset>
          </RADialog>
        </Modal>
      </ModalOverlay>
    );
  },
);

Dialog.displayName = 'Dialog';

/**
 * The header section of a Dialog, containing the title and a close button.
 *
 * @public
 */
export const DialogHeader = forwardRef<
  React.ElementRef<'div'>,
  DialogHeaderProps
>((props, ref) => {
  const messages = useBUIMessages(dialogMessages);
  const { ownProps, restProps } = useDefinition(DialogHeaderDefinition, props);
  const { classes, children } = ownProps;

  return (
    <Flex ref={ref} className={classes.root} {...restProps}>
      <Heading slot="title" className={classes.title}>
        {children}
      </Heading>
      <Button
        name="close"
        aria-label={messages.close}
        variant="tertiary"
        slot="close"
      >
        <RiCloseLine />
      </Button>
    </Flex>
  );
});
DialogHeader.displayName = 'DialogHeader';

/**
 * The main scrollable content area of a Dialog.
 *
 * @public
 */
export const DialogBody = forwardRef<React.ElementRef<'div'>, DialogBodyProps>(
  (props, ref) => {
    const { ownProps, restProps } = useDefinition(DialogBodyDefinition, props);
    const { classes, children } = ownProps;

    return (
      <div className={classes.root} ref={ref} {...restProps}>
        {children}
      </div>
    );
  },
);

DialogBody.displayName = 'DialogBody';

/**
 * The footer section of a Dialog, typically used to place action buttons.
 *
 * @public
 */
export const DialogFooter = forwardRef<
  React.ElementRef<'div'>,
  DialogFooterProps
>((props, ref) => {
  const { ownProps, restProps } = useDefinition(DialogFooterDefinition, props);
  const { classes, children } = ownProps;

  return (
    <div ref={ref} className={classes.root} {...restProps}>
      {children}
    </div>
  );
});
DialogFooter.displayName = 'DialogFooter';
