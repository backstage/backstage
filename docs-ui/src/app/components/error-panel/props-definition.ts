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
  marginPropDefs,
  spacingValues,
  stylePropDefs,
  type PropDef,
} from '@/utils/propDefs';

export const errorPanelPropDefs: Record<string, PropDef> = {
  error: {
    type: 'enum',
    values: ['Error'],
    required: true,
    description: 'The error to inspect.',
  },
  title: {
    type: 'string',
    description: 'Summary shown when collapsed. Defaults to the error message.',
  },
  defaultExpanded: {
    type: 'boolean',
    description: 'Show the details initially. Defaults to false.',
  },
  children: {
    type: 'enum',
    values: ['React.ReactNode'],
    description: 'Additional content or actions below the details.',
  },
  ...marginPropDefs(spacingValues),
  ...classNamePropDefs,
  ...stylePropDefs,
};
