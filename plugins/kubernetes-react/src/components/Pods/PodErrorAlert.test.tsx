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

import { storageApiRef } from '@backstage/core-plugin-api';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { fireEvent, screen } from '@testing-library/react';
import { PodErrorAlert } from './PodErrorAlert';

it('honors previously dismissed banners and persists new dismissals by ID', async () => {
  const storage = mockApis.storage();
  const notifications = storage.forBucket('notifications');
  await notifications.set('dismissedBanners', ['other', 'events']);
  await renderInTestApp(
    <TestApiProvider apis={[[storageApiRef, storage]]}>
      <PodErrorAlert id="events" message="Events failed" />
      <PodErrorAlert id="pod-logs" message="Logs failed" />
    </TestApiProvider>,
  );
  expect(screen.queryByText('Events failed')).not.toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Logs failed');
  // UserSettingsStorage only provides loaded values through its observable.
  jest.spyOn(notifications, 'snapshot').mockReturnValueOnce({
    key: 'dismissedBanners',
    presence: 'unknown',
  });
  fireEvent.click(
    screen.getByRole('button', { name: 'Permanently dismiss this message' }),
  );
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(notifications.snapshot('dismissedBanners').value).toEqual([
    'other',
    'events',
    'pod-logs',
  ]);
});
