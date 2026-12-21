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

import { defineComponent } from '../../hooks/useDefinition';
import type { EmptyStateOwnProps } from './types';
import styles from './EmptyState.module.css';

/**
 * Component definition for EmptyState
 * @public
 */
export const EmptyStateDefinition = defineComponent<EmptyStateOwnProps>()({
  styles,
  classNames: {
    root: 'bui-EmptyState',
    layout: 'bui-EmptyStateLayout',
    icon: 'bui-EmptyStateIcon',
    content: 'bui-EmptyStateContent',
    title: 'bui-EmptyStateTitle',
    description: 'bui-EmptyStateDescription',
    action: 'bui-EmptyStateAction',
  },
  propDefs: {
    title: {},
    description: {},
    icon: {},
    action: {},
    className: {},
    style: {},
  },
  utilityProps: ['m', 'mb', 'ml', 'mr', 'mt', 'mx', 'my'],
});
