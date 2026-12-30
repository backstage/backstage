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
    type: 'boolean',
    description: 'Wraps long lines instead of scrolling sideways.',
  },
  onCopyLog: {
    type: 'enum',
    values: ['() => void | Promise<void>'],
    description: 'Shows a copy button that calls this function.',
  },
  onDownloadLog: {
    type: 'enum',
    values: ['() => void'],
    description: 'Shows a download button that calls this function.',
  },
  labels: {
    type: 'enum',
    values: ['Partial<LogViewerLabels>'],
    description: 'Replaces the default English texts.',
  },
  ...classNamePropDefs,
  ...stylePropDefs,
};
