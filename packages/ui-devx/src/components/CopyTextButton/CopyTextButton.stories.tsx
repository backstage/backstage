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
import { BUIProvider, Flex, Text } from '@backstage/ui';
import { CopyTextButton } from '.';

const meta = preview.meta({
  title: 'Backstage UI DevX/CopyTextButton',
  component: CopyTextButton,
  args: { text: 'component:default/example' },
  decorators: [
    Story => (
      <BUIProvider>
        <Story />
      </BUIProvider>
    ),
  ],
});

export const Default = meta.story({});
export const Inline = meta.story({
  args: {
    variant: 'tertiary',
    'aria-label': 'Copy entity reference',
    tooltipText: 'Entity reference copied',
  },
  render: args => (
    <Flex align="center" gap="2">
      <Text>{args.text}</Text>
      <CopyTextButton {...args} />
    </Flex>
  ),
});
