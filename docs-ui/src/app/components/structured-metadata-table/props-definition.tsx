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

import { classNamePropDefs, type PropDef } from '@/utils/propDefs';

export const metadataPropDefs: Record<string, PropDef> = {
  metadata: {
    type: 'string',
    values: 'Record<string, unknown>',
    required: true,
    description:
      'One row per key. Values can include React elements, arrays and nested objects.',
  },
  dense: {
    type: 'boolean',
    default: 'true',
    description: 'Use compact row spacing.',
  },
  options: {
    type: 'complex',
    complexType: {
      name: 'Options',
      properties: {
        titleFormat: {
          type: '(key: string) => string',
          description:
            'Format keys at every level. Defaults to Lodash startCase.',
        },
        nestedValuesAsYaml: {
          type: 'boolean',
          description:
            'Display nested objects and arrays as YAML. Defaults to false.',
        },
      },
    },
    description: 'Customize labels and nested values.',
  },
  ...classNamePropDefs,
};
