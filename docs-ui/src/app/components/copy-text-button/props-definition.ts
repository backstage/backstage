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

import type { PropDef } from '@/utils/propDefs';
import { buttonIconPropDefs } from '../button-icon/props-definition';

export const copyTextButtonPropDefs: Record<string, PropDef> = {
  text: {
    type: 'string',
    required: true,
    description: 'Text to write to the clipboard.',
  },
  'aria-label': {
    type: 'string',
    default: 'Copy text',
    description: 'Accessible name of the button.',
  },
  variant: buttonIconPropDefs.variant,
  size: buttonIconPropDefs.size,
  tooltipText: {
    type: 'string',
    default: 'Text copied to clipboard',
    description: 'Message shown and announced after a successful copy.',
  },
  errorTooltipText: {
    type: 'string',
    default: 'Copy failed',
    description: 'Message shown and announced when the copy fails.',
  },
  tooltipDelay: {
    type: 'number',
    default: '1000',
    description: 'How long to show the result in milliseconds.',
  },
};
