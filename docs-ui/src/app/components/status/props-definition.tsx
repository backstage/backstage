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
  childrenPropDefs,
  type PropDef,
} from '@/utils/propDefs';

export const statusPropDefs: Record<string, PropDef> = {
  status: {
    type: 'enum',
    values: ['success', 'warning', 'danger', 'pending', 'running', 'aborted'],
    required: true,
    description: 'The state represented by the icon.',
  },
  ...childrenPropDefs,
  ...classNamePropDefs,
};
