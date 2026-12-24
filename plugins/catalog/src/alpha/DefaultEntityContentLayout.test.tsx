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

import { render, screen } from '@testing-library/react';
import { DefaultEntityContentLayout } from './DefaultEntityContentLayout';

jest.mock('../components/EntitySwitch', () => ({
  EntitySwitch: Object.assign(() => null, { Case: () => null }),
}));

it('renders legacy summary cards in content order and keeps info cards separate', () => {
  render(
    <DefaultEntityContentLayout
      cards={[
        { type: 'content', element: <div>First</div> },
        { type: 'info', element: <div>Info</div> },
        { type: 'summary' as any, element: <div>Legacy</div> },
        { element: <div>Last</div> },
      ]}
    />,
  );
  const content = screen.getByText('First').parentElement!;
  expect(Array.from(content.children)).toEqual([
    screen.getByText('First'),
    screen.getByText('Legacy'),
    screen.getByText('Last'),
  ]);
  expect(content).not.toContainElement(screen.getByText('Info'));
});
