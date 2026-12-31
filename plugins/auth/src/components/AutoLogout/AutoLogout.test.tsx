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

import { coreApis, IdentityApi } from '@backstage/frontend-plugin-api';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useIdleTimer } from 'react-idle-timer';
import authPlugin from '../../plugin';

jest.mock('react-idle-timer', () => ({ useIdleTimer: jest.fn() }));

const lastSeenKey = '@backstage/autologout:lastSeenOnline';

function renderAutoLogout(identity: Partial<IdentityApi>, config = {}) {
  return renderInTestApp(<></>, {
    features: [authPlugin],
    apis: [[coreApis.identity, identity]],
    config: {
      app: {
        extensions: [
          { 'app-root-element:auth/auto-logout': { disabled: false, config } },
        ],
      },
      // Legacy configuration should never affect the extension.
      auth: { autologout: { enabled: false, idleTimeoutMinutes: 60 } },
    },
  });
}

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  jest.clearAllMocks();
  localStorage.removeItem(lastSeenKey);
});

it('uses the configured timeout, allows staying signed in and signs out on idle', async () => {
  const activate = jest.fn();
  const signOut = jest.fn();
  const timer = useIdleTimer as jest.Mock;
  timer.mockReturnValue({ activate, getRemainingTime: () => 1000 });
  const identity = {
    getCredentials: async () => ({ token: 'test-token' }),
    signOut,
  };
  renderAutoLogout(identity, {
    idleTimeoutMinutes: 5,
    promptBeforeIdleSeconds: 1,
  });
  await waitFor(() => expect(timer).toHaveBeenCalled());
  expect(timer).toHaveBeenCalledWith(
    expect.objectContaining({
      timeout: 300000,
      promptBeforeIdle: 1000,
      crossTab: true,
    }),
  );
  expect(localStorage.getItem(lastSeenKey)).toBeTruthy();
  const { onPrompt, onIdle } = timer.mock.calls[0][0];
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await act(() => onPrompt());
  expect(
    await screen.findByRole('dialog', {
      name: 'Logging out due to inactivity',
    }),
  ).toHaveTextContent('in 1 second.');
  fireEvent.click(
    screen.getByRole('button', { name: "Yes! Don't log me out" }),
  );
  expect(activate).toHaveBeenCalledTimes(1);
  expect(signOut).not.toHaveBeenCalled();
  await act(() => onPrompt());
  act(() => onIdle());
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  expect(localStorage.getItem(lastSeenKey)).toBeNull();
});

it('signs out users returning after the default timeout before starting a timer', async () => {
  const signOut = jest.fn();
  const identity = {
    getCredentials: async () => ({ token: 'test-token' }),
    signOut,
  };
  localStorage.setItem(lastSeenKey, new Date(Date.now() - 901_000).toJSON());
  renderAutoLogout(identity);
  await waitFor(() =>
    expect(signOut).toHaveBeenCalledWith({ preserveLocation: true }),
  );
  expect(localStorage.getItem(lastSeenKey)).toBeNull();
  expect(useIdleTimer).not.toHaveBeenCalled();
});

it('can disable both the prompt and disconnected logout', async () => {
  const signOut = jest.fn();
  const identity = {
    getCredentials: async () => ({ token: 'test-token' }),
    signOut,
  };
  localStorage.setItem(lastSeenKey, new Date(0).toJSON());
  renderAutoLogout(identity, {
    logoutIfDisconnected: false,
    promptBeforeIdleSeconds: 0,
  });
  await waitFor(() =>
    expect(useIdleTimer).toHaveBeenCalledWith(
      expect.objectContaining({
        timeout: 900_000,
        onAction: undefined,
        onPrompt: undefined,
        promptBeforeIdle: undefined,
      }),
    ),
  );
  expect(localStorage.getItem(lastSeenKey)).toBeNull();
  expect(signOut).not.toHaveBeenCalled();
});

it('skips idle and disconnected logout without a token', async () => {
  const identity = {
    getCredentials: async () => ({}),
    signOut: jest.fn(),
  };
  localStorage.setItem(lastSeenKey, new Date(0).toJSON());
  renderAutoLogout(identity);
  await waitFor(() => expect(localStorage.getItem(lastSeenKey)).toBeNull());
  expect(useIdleTimer).not.toHaveBeenCalled();
  expect(identity.signOut).not.toHaveBeenCalled();
});

it('still signs out on idle when storage is blocked', async () => {
  const identity = {
    getCredentials: async () => ({ token: 'test-token' }),
    signOut: jest.fn(),
  };
  const blocked = (key: string) => {
    if (key === lastSeenKey) {
      throw new Error('Storage disabled');
    }
    return null;
  };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
  renderAutoLogout(identity);
  await waitFor(() => expect(useIdleTimer).toHaveBeenCalled());
  const { onAction, onIdle } = (useIdleTimer as jest.Mock).mock.calls[0][0];
  act(() => {
    onAction();
    onIdle();
  });
  await waitFor(() => expect(identity.signOut).toHaveBeenCalledTimes(1));
});

it('keeps the timestamp until a failed session check succeeds', async () => {
  jest.useFakeTimers();
  // The session expires during the five-second retry delay.
  const lastSeen = new Date(Date.now() - 898_000).toJSON();
  localStorage.setItem(lastSeenKey, lastSeen);
  const identity = {
    getCredentials: jest
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue({ token: 'test-token' }),
    signOut: jest.fn(),
  };
  renderAutoLogout(identity);

  await act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
  expect(identity.getCredentials).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(lastSeenKey)).toBe(lastSeen);
  expect(identity.signOut).not.toHaveBeenCalled();

  await act(async () => {
    await jest.advanceTimersByTimeAsync(5000);
  });
  expect(identity.getCredentials).toHaveBeenCalledTimes(2);
  expect(identity.signOut).toHaveBeenCalledWith({ preserveLocation: true });
  expect(localStorage.getItem(lastSeenKey)).toBeNull();
  expect(useIdleTimer).not.toHaveBeenCalled();
});

it.each(['startup', 'idle'])(
  'retries failed %s logout without extending the session',
  async source => {
    jest.useFakeTimers();
    const signOut = jest
      .fn()
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValue(undefined);
    const identity = {
      getCredentials: async () => ({ token: 'test-token' }),
      signOut,
    };
    if (source === 'startup') {
      localStorage.setItem(lastSeenKey, new Date(0).toJSON());
    }
    renderAutoLogout(identity);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000);
    });
    const lastSeen = localStorage.getItem(lastSeenKey);
    if (source === 'idle') {
      const { onIdle, onAction } = (useIdleTimer as jest.Mock).mock.calls[0][0];
      await act(async () => {
        await jest.advanceTimersByTimeAsync(901_000);
        onIdle();
        onAction();
        onIdle();
      });
    }
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(lastSeen).toBeTruthy();
    expect(localStorage.getItem(lastSeenKey)).toBe(lastSeen);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(5000);
    });
    expect(signOut).toHaveBeenCalledTimes(2);
    expect(signOut.mock.calls[1]).toEqual(
      source === 'startup' ? [{ preserveLocation: true }] : [],
    );
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
  },
);

it('cancels pending logout retries on unmount', async () => {
  jest.useFakeTimers();
  const signOut = jest.fn().mockRejectedValue(new Error('Offline'));
  const lastSeen = new Date(0).toJSON();
  localStorage.setItem(lastSeenKey, lastSeen);
  const { unmount } = renderAutoLogout({
    getCredentials: async () => ({ token: 'test-token' }),
    signOut,
  });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
  unmount();
  await jest.advanceTimersByTimeAsync(10000);
  expect(signOut).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(lastSeenKey)).toBe(lastSeen);
});

it('cancels the next session check on unmount', async () => {
  jest.useFakeTimers();
  const getCredentials = jest.fn().mockRejectedValue(new Error('Offline'));
  const { unmount } = renderAutoLogout({ getCredentials });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
  expect(getCredentials).toHaveBeenCalledTimes(1);
  unmount();
  await jest.advanceTimersByTimeAsync(10_000);
  expect(getCredentials).toHaveBeenCalledTimes(1);
});

it('rejects invalid idle and prompt timeouts', () => {
  expect(() => renderAutoLogout({}, { idleTimeoutMinutes: 0.1 })).toThrow(
    /idleTimeoutMinutes/,
  );
  expect(() => renderAutoLogout({}, { promptBeforeIdleSeconds: -1 })).toThrow(
    /promptBeforeIdleSeconds/,
  );
  expect(() =>
    renderAutoLogout(
      {},
      { idleTimeoutMinutes: 0.5, promptBeforeIdleSeconds: 30 },
    ),
  ).toThrow(/promptBeforeIdleSeconds must be less/);
});
