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

import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { coreApis, PendingOAuthRequest } from '@backstage/frontend-plugin-api';
import Observable from 'zen-observable';

it('keeps requests open until resolved and allows retrying after login fails', async () => {
  let fail: (error: Error) => void;
  const trigger = jest.fn(
    () =>
      new Promise<void>((_, reject) => {
        fail = reject;
      }),
  );
  const first = {
    provider: { id: 'one', title: 'One', icon: null },
    trigger,
    reject: jest.fn(),
  };
  const second = {
    provider: {
      id: 'two',
      title: 'Two',
      message: 'Allow access',
      icon: <span>Icon</span>,
    },
    trigger: jest.fn(),
    reject: jest.fn(),
  };
  let observer: ZenObservable.SubscriptionObserver<PendingOAuthRequest[]>;
  const unsubscribe = jest.fn();
  const authRequest$ = () =>
    new Observable<PendingOAuthRequest[]>(subscriber => {
      observer = subscriber;
      subscriber.next([first, second]);
      return unsubscribe;
    });
  const { unmount } = renderTestApp({
    apis: [[coreApis.internal.oauthRequest, { authRequest$ }]],
    config: { app: { title: 'Portal' }, enableExperimentalRedirectFlow: true },
  });
  const dialog = await screen.findByRole('dialog', { name: 'Login Required' });
  expect(screen.getByText(/http redirect/)).toBeInTheDocument();
  expect(screen.getByText(/allow Portal access to One/)).toBeInTheDocument();
  expect(screen.getByText('Allow access')).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(dialog).toBeInTheDocument();
  const [one, two] = screen.getAllByRole('button', { name: 'Log in' });
  expect(one).toHaveAccessibleDescription('One');
  expect(two).toHaveAccessibleDescription('Two');
  await userEvent.click(one);
  expect(trigger).toHaveBeenCalledTimes(1);
  expect(two).toBeDisabled();
  await act(async () => fail(new Error('Access denied')));
  expect(await screen.findByRole('alert')).toHaveTextContent('Access denied');
  expect(two).toBeEnabled();
  await userEvent.click(one);
  expect(trigger).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  const failRejectedLogin = fail!;
  await userEvent.click(screen.getByRole('button', { name: 'Reject All' }));
  expect(first.reject).toHaveBeenCalledTimes(1);
  expect(second.reject).toHaveBeenCalledTimes(1);
  await act(async () => {
    observer.next([]);
    observer.next([{ ...first }]);
  });
  const reopened = await screen.findByRole('button', { name: 'Log in' });
  expect(reopened).toBeEnabled();
  await userEvent.click(reopened);
  expect(reopened).toBeDisabled();
  await act(async () => failRejectedLogin(new Error('Stale login')));
  expect(reopened).toBeDisabled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await act(async () => fail(new Error('New login failed')));
  expect(reopened).toBeEnabled();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'New login failed',
  );
  await act(async () => observer.next([]));
  expect(dialog).not.toBeInTheDocument();
  unmount();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
});
