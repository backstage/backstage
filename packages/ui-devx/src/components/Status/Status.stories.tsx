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

// eslint-disable-next-line @backstage/no-relative-monorepo-imports
import preview from '../../../../../.storybook/preview';
import { Status } from '.';
import { Flex, BUIProvider } from '@backstage/ui';

const meta = preview.meta({
  title: 'Backstage UI DevX/Status',
  component: Status,
  args: { status: 'success' },
  decorators: [
    Story => (
      <BUIProvider>
        <Story />
      </BUIProvider>
    ),
  ],
});

export const Default = meta.story({
  args: { children: 'Healthy' },
});

const states = [
  'success',
  'warning',
  'danger',
  'pending',
  'running',
  'aborted',
] as const;

export const States = meta.story({
  render: () => (
    <Flex direction="column">
      {states.map(status => (
        <Status key={status} status={status}>
          {status}
        </Status>
      ))}
    </Flex>
  ),
});

export const IconOnly = meta.story({
  render: () => (
    <Flex>
      {states.map(status => (
        <Status key={status} status={status} aria-label={status} />
      ))}
    </Flex>
  ),
});
