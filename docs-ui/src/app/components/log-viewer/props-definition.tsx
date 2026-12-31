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

import {
  classNamePropDefs,
  stylePropDefs,
  type PropDef,
} from '@/utils/propDefs';

export const logViewerPropDefs: Record<string, PropDef> = {
  text: {
    type: 'string',
    required: true,
    description: 'The log to display, which can contain ANSI color codes.',
  },
  textWrap: {
    type: 'enum',
    values: ['wrap', 'nowrap'],
    default: 'nowrap',
    description: 'Whether long lines wrap or scroll sideways.',
  },
  customActions: {
    type: 'enum',
    values: ['ReactNode'],
    description:
      'Extra controls, such as a download button, after the built-in ones.',
  },
  lineLinks: {
    type: 'boolean',
    default: 'false',
    description:
      'Whether lines can be linked to, through the hash of the page address.',
  },
  ...classNamePropDefs,
  ...stylePropDefs,
};
