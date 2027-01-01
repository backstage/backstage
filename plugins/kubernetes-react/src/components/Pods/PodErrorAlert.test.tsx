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

import { renderInTestApp } from '@backstage/test-utils';
import { fireEvent, screen } from '@testing-library/react';
import { PodErrorAlert } from './PodErrorAlert';

afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
});

it('remembers dismissed alerts independently across remounts', async () => {
  const { unmount } = await renderInTestApp(
    <PodErrorAlert id="events" message="Events failed" />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss this message' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  unmount();

  await renderInTestApp(
    <>
      <PodErrorAlert id="events" message="Events failed" />
      <PodErrorAlert id="pod-logs" message="Logs failed" />
    </>,
  );
  expect(screen.queryByText('Events failed')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Logs failed');
});

it('dismisses the alert when the browser blocks storage writes', async () => {
  await renderInTestApp(<PodErrorAlert id="events" message="Events failed" />);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Storage disabled');
  });
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss this message' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
