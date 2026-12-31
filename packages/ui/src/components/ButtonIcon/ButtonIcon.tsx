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

import { useBUIMessages, buttonIconMessages } from '@internal/ui-messages';
import { forwardRef, Ref } from 'react';
import { Button as RAButton, ProgressBar } from 'react-aria-components';
import { RiLoader4Line } from '@remixicon/react';
import type { ButtonIconProps } from './types';
import { useDefinition } from '../../hooks/useDefinition';
import { ButtonIconDefinition } from './definition';

/**
 * An icon-only button that supports a loading state and requires an accessible label.
 *
 * @public
 */
export const ButtonIcon = forwardRef(
  (props: ButtonIconProps, ref: Ref<HTMLButtonElement>) => {
    const messages = useBUIMessages(buttonIconMessages);
    const { ownProps, restProps, dataAttributes } = useDefinition(
      ButtonIconDefinition,
      // Merge deprecated `loading` into `isPending` so data attributes and
      // internal logic only need to check a single prop.
      {
        ...props,
        isPending:
          props.isPending || props.loading
            ? true
            : props.isPending ?? props.loading,
      },
    );
    const { classes, icon, isPending } = ownProps;

    return (
      <RAButton
        className={classes.root}
        ref={ref}
        isPending={isPending}
        {...dataAttributes}
        {...restProps}
      >
        {({ isPending }) => (
          <>
            <span className={classes.content}>{icon}</span>

            {isPending && (
              <ProgressBar
                aria-label={messages.loading}
                isIndeterminate
                className={classes.spinner}
              >
                <RiLoader4Line aria-hidden="true" />
              </ProgressBar>
            )}
          </>
        )}
      </RAButton>
    );
  },
);

ButtonIcon.displayName = 'ButtonIcon';
