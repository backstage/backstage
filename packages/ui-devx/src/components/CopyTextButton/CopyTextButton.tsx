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

import { forwardRef, useEffect, useRef, useState } from 'react';
import {
  ButtonIcon,
  Tooltip,
  TooltipTrigger,
  VisuallyHidden,
} from '@backstage/ui';
import { RiFileCopyLine } from '@remixicon/react';
import copyToClipboard from 'copy-to-clipboard';
import type { CopyTextButtonProps } from './types';

async function copyText(text: string) {
  try {
    if (typeof window.navigator.clipboard?.writeText === 'function') {
      await window.navigator.clipboard.writeText(text);
      return true;
    }
    return copyToClipboard(text);
  } catch {
    return false;
  }
}

/**
 * Copies text to the clipboard and announces the result.
 *
 * @public
 */
export const CopyTextButton = forwardRef<
  HTMLButtonElement,
  CopyTextButtonProps
>(
  (
    {
      text,
      'aria-label': ariaLabel = 'Copy text',
      tooltipText = 'Text copied to clipboard',
      errorTooltipText = 'Copy failed',
      tooltipDelay = 1000,
      size,
      variant,
    },
    ref,
  ) => {
    const [feedback, setFeedback] = useState<{ message: string }>();
    const attempt = useRef<symbol>();

    useEffect(() => {
      setFeedback(undefined);
      return () => {
        // Ignore pending writes after the text changes or the button unmounts.
        attempt.current = undefined;
      };
    }, [text]);

    useEffect(() => {
      if (!feedback) {
        return undefined;
      }
      const timer = setTimeout(() => setFeedback(undefined), tooltipDelay);
      return () => clearTimeout(timer);
    }, [feedback, tooltipDelay]);

    async function copy() {
      const current = Symbol();
      attempt.current = current;
      setFeedback(undefined);
      const copied = await copyText(text);
      if (current === attempt.current) {
        setFeedback({ message: copied ? tooltipText : errorTooltipText });
      }
    }

    return (
      <>
        <TooltipTrigger
          isOpen={Boolean(feedback)}
          onOpenChange={open => {
            if (!open) setFeedback(undefined);
          }}
        >
          <ButtonIcon
            ref={ref}
            size={size}
            variant={variant}
            icon={<RiFileCopyLine />}
            aria-label={ariaLabel}
            onPress={copy}
          />
          <Tooltip>{feedback?.message}</Tooltip>
        </TooltipTrigger>
        <VisuallyHidden role="status">{feedback?.message}</VisuallyHidden>
      </>
    );
  },
);
CopyTextButton.displayName = 'CopyTextButton';
