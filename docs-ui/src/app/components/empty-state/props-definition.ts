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

export const emptyStatePropDefs: Record<string, PropDef> = {
  title: {
    type: 'string',
    required: true,
    description: 'Heading describing what is missing.',
  },
  description: {
    type: 'enum',
    values: ['React.ReactNode'],
    description:
      'Inline content explaining why the view is empty or what to do next.',
  },
  icon: {
    type: 'enum',
    values: ['React.ReactElement'],
    description: 'Decorative icon hidden from assistive technology.',
  },
  action: {
    type: 'enum',
    values: ['React.ReactNode'],
    description: 'An action displayed below the message.',
  },
  ...marginPropDefs(spacingValues),
  ...classNamePropDefs,
  ...stylePropDefs,
};
