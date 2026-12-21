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

import preview from '../../../../../.storybook/preview';
import { RiSearchLine } from '@remixicon/react';
import { Button } from '../Button';
import { EmptyState } from './EmptyState';

const meta = preview.meta({
  title: 'Backstage UI/EmptyState',
  component: EmptyState,
});

export const Default = meta.story({
  args: {
    title: 'No matching components',
    description:
      'No components match “payments” with the current filters. Try a different search or clear the filters.',
    icon: <RiSearchLine />,
    action: (
      <Button size="small" variant="secondary">
        Clear filters
      </Button>
    ),
  },
});

export const WithoutAction = meta.story({
  args: {
    title: 'No feature flags',
    description:
      'When plugins register feature flags, you can turn them on or off here.',
  },
});

export const TitleOnly = meta.story({
  args: { title: 'No recent searches' },
});
