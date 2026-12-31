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
import { ResponseError } from '@backstage/errors';
import { BUIProvider, Button } from '@backstage/ui';
import { ErrorPanel } from '.';

const error = new TypeError('Failed to fetch components');
// Browser stack traces include build-specific URLs and line numbers.
delete error.stack;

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
  args: { defaultExpanded: true },
  loaders: [
    async () => {
      const body = {
        error: { name: 'NotFoundError', message: 'Component not found' },
        request: {
          method: 'GET',
          url: '/api/catalog/entities/by-name/component/default/orders',
        },
        response: { statusCode: 404 },
      };
      const response = new Response(JSON.stringify(body), {
        status: 404,
        statusText: 'Not Found',
        headers: { 'Content-Type': 'application/json' },
      });
      return { error: await ResponseError.fromResponse(response) };
    },
  ],
  render: (args, { loaded }) => <ErrorPanel {...args} error={loaded.error} />,
});
