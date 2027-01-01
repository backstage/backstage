/*
 * Copyright 2022 The Backstage Authors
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

import { renderInTestApp } from '@backstage/test-utils';

import { TaskStatusColumn } from './TaskStatusColumn';

describe('<TaskStatusColumn />', () => {
  it.each(['processing', 'error', 'completed'])(
    'should render the column with the status %s',
    async status => {
      const props = {
        status: status,
      };

      const { getByText } = await renderInTestApp(
        <TaskStatusColumn {...props} />,
      );

      const text = getByText(status);
      expect(text).toBeDefined();
    },
  );

  it('should render waiting tasks as pending', async () => {
    const screen = await renderInTestApp(<TaskStatusColumn status="waiting" />);

    expect(screen.getByText('waiting')).toBeInTheDocument();
    expect(screen.getByTestId('status-pending')).toBeInTheDocument();
  });
});
