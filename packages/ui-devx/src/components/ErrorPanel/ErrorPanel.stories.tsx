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
import { BUIProvider, Button } from '@backstage/ui';
import { ErrorPanel } from '.';

const error = {
  name: 'TypeError',
  message: 'Failed to fetch components',
  stack:
    'TypeError: Failed to fetch components\n    at getEntities (catalog.ts:42:11)',
};
const meta = preview.meta({
  title: 'Backstage UI DevX/ErrorPanel',
  component: ErrorPanel,
  args: { error },
  decorators: [
    Story => (
      <BUIProvider>
        <Story />
      </BUIProvider>
    ),
  ],
});

export const Default = meta.story({});
export const Expanded = meta.story({
  args: {
    title: 'Error in catalog',
    defaultExpanded: true,
    children: <Button variant="secondary">Retry</Button>,
  },
});

export const HttpError = meta.story({
  args: {
    defaultExpanded: true,
    error: Object.assign(new Error('Request failed with 404 Not Found'), {
      name: 'ResponseError',
      statusCode: 404,
      statusText: 'Not Found',
      response: {},
      cause: { name: 'NotFoundError', message: 'Component not found' },
      body: {
        error: { name: 'NotFoundError', message: 'Component not found' },
        request: {
          method: 'GET',
          url: '/api/catalog/entities/by-name/component/default/orders',
        },
        response: { statusCode: 404 },
      },
    }),
  },
});
