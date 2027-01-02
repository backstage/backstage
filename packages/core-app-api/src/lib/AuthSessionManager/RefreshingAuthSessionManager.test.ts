/*
 * Copyright 2020 The Backstage Authors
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

import { RefreshingAuthSessionManager } from './RefreshingAuthSessionManager';
import { SessionState } from '@backstage/core-plugin-api';
import { AuthConnectorRefreshSessionOptions } from '../AuthConnector';
import { AuthConnectionError } from '../AuthConnector/errors';

const defaultOptions = {
  sessionScopes: (session: { scopes: Set<string> }) => session.scopes,
  sessionShouldRefresh: (session: { expired: boolean }) => session.expired,
};

describe('RefreshingAuthSessionManager', () => {
  it('should save result from createSession', async () => {
    const createSession = jest.fn().mockResolvedValue({ expired: false });
    const refreshSession = jest.fn().mockRejectedValue(new Error('NOPE'));
    const removeSession = jest.fn();
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession, removeSession },
      ...defaultOptions,
    } as any);
    const stateSubscriber = jest.fn();
    manager.sessionState$().subscribe(stateSubscriber);

    await Promise.resolve(); // Wait a tick for observer to post a value

    expect(stateSubscriber.mock.calls).toEqual([[SessionState.SignedOut]]);
    await manager.getSession({});
    expect(createSession).toHaveBeenCalledTimes(1);

    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
    ]);
    await manager.getSession({});
    expect(createSession).toHaveBeenCalledTimes(1);

    expect(refreshSession).toHaveBeenCalledWith({ scopes: new Set() });
    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
    ]);

    expect(removeSession).toHaveBeenCalledTimes(0);
    await manager.removeSession();
    expect(removeSession).toHaveBeenCalledTimes(1);
    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
      [SessionState.SignedOut],
    ]);
  });

  it('should ask consent only if scopes have changed', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn().mockRejectedValue(new Error('NOPE'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    createSession.mockResolvedValue({
      scopes: new Set(['a']),
      expired: false,
    });
    await manager.getSession({ scopes: new Set(['a']) });
    expect(createSession).toHaveBeenCalledTimes(1);

    await manager.getSession({ scopes: new Set(['a']) });
    expect(createSession).toHaveBeenCalledTimes(1);

    await manager.getSession({ scopes: new Set(['b']) });
    expect(createSession).toHaveBeenCalledTimes(2);
  });

  it('should check for session expiry', async () => {
    const createSession = jest.fn();
    const refreshSession = jest
      .fn()
      .mockRejectedValueOnce(new Error('NOPE'))
      .mockResolvedValue({ scopes: new Set(['a']) });
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    createSession.mockResolvedValue({
      scopes: new Set(['a']),
      expired: true,
    });

    await manager.getSession({ scopes: new Set(['a']) });
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(refreshSession).toHaveBeenCalledWith({ scopes: new Set(['a']) });

    await manager.getSession({ scopes: new Set(['a']) });
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(refreshSession).toHaveBeenCalledTimes(2);
  });

  it('should handle user closed popup', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn().mockRejectedValue(new Error('NOPE'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    createSession.mockRejectedValueOnce(new Error('some error'));
    await expect(
      manager.getSession({ scopes: new Set(['a']) }),
    ).rejects.toThrow('some error');
  });

  it('should not get optional session', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn().mockRejectedValue(new Error('NOPE'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    expect(await manager.getSession({ optional: true })).toBe(undefined);
    expect(createSession).toHaveBeenCalledTimes(0);
    expect(refreshSession).toHaveBeenCalledWith({ scopes: new Set() });
  });

  it('should forward option to instantly show auth popup after attempting refresh', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn().mockRejectedValue(new Error('NOPE'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    expect(await manager.getSession({ instantPopup: true })).toBe(undefined);
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(createSession).toHaveBeenCalledWith({
      scopes: new Set(),
      instantPopup: true,
    });
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it('should remove session straight away', async () => {
    const removeSession = jest.fn();
    const manager = new RefreshingAuthSessionManager({
      connector: { removeSession },
      ...defaultOptions,
    } as any);

    await manager.removeSession();
    expect(removeSession).toHaveBeenCalled();
    expect(await manager.getSession({ optional: true })).toBe(undefined);
  });

  it('should handle two simultaneous session refreshes with same scopes', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn(
      async (options?: AuthConnectorRefreshSessionOptions) => ({
        scopes: options?.scopes ?? new Set(),
        expired: false,
      }),
    );
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    const sessionPromise1 = manager.getSession({ scopes: new Set(['a']) });
    const sessionPromise2 = manager.getSession({ scopes: new Set(['a']) });

    const [session1, session2] = await Promise.all([
      sessionPromise1,
      sessionPromise2,
    ]);

    expect(session1).toEqual({ scopes: new Set(['a']), expired: false });
    expect(session2).toEqual({ scopes: new Set(['a']), expired: false });
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it('should handle two simultaneous session refreshes with different scopes', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn(
      async (options?: AuthConnectorRefreshSessionOptions) => ({
        scopes: options?.scopes ?? new Set(),
        expired: false,
      }),
    );
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    const sessionPromise1 = manager.getSession({ scopes: new Set(['a']) });
    const sessionPromise2 = manager.getSession({ scopes: new Set(['b']) });

    const [session1, session2] = await Promise.all([
      sessionPromise1,
      sessionPromise2,
    ]);

    expect(session1).toEqual({ scopes: new Set(['a']), expired: false });
    expect(session2).toEqual({ scopes: new Set(['a', 'b']), expired: false });
    expect(refreshSession).toHaveBeenCalledTimes(2);
  });

  it('should handle multiple simultaneous session refreshes with different scopes', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn(
      async (options?: AuthConnectorRefreshSessionOptions) => ({
        scopes: options?.scopes ?? new Set(),
        expired: false,
      }),
    );
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    const sessionPromise1 = manager.getSession({ scopes: new Set(['a']) });
    const sessionPromise2 = manager.getSession({ scopes: new Set(['a', 'b']) });
    const sessionPromise3 = manager.getSession({ scopes: new Set(['b', 'c']) });
    const sessionPromise4 = manager.getSession({ scopes: new Set(['a', 'c']) });

    const [session1, session2, session3, session4] = await Promise.all([
      sessionPromise1,
      sessionPromise2,
      sessionPromise3,
      sessionPromise4,
    ]);

    expect(session1).toEqual({ scopes: new Set(['a']), expired: false });
    expect(session2).toEqual({ scopes: new Set(['a', 'b']), expired: false });
    expect(session3).toEqual({
      scopes: new Set(['a', 'b', 'c']),
      expired: false,
    });
    expect(session4).toEqual({
      scopes: new Set(['a', 'b', 'c']),
      expired: false,
    });
    expect(refreshSession).toHaveBeenCalledTimes(3);
  });

  it("should fall back to create a new session if refresh doesn't provide the correct scopes", async () => {
    const createSession = jest
      .fn()
      .mockResolvedValue({ scopes: new Set(['c']), expired: false });
    const refreshSession = jest
      .fn()
      .mockResolvedValue({ scopes: new Set(['b']), expired: false });
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    const session = await manager.getSession({ scopes: new Set(['a']) });

    expect(session).toEqual({ scopes: new Set(['c']), expired: false });
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(createSession).toHaveBeenCalledTimes(1);
  });

  it('should create a new session if refresh fails with existing expired session', async () => {
    const createSession = jest.fn();
    const refreshSession = jest.fn().mockRejectedValue(new Error('NOPE'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    createSession.mockResolvedValue({
      scopes: new Set(['a']),
      expired: true,
    });
    await manager.getSession({ scopes: new Set(['a']) });
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(createSession).toHaveBeenCalledTimes(1);

    await manager.getSession({ scopes: new Set(['a']) });
    // call refresh session only once
    expect(refreshSession).toHaveBeenCalledTimes(2);
    expect(createSession).toHaveBeenCalledTimes(2);
  });

  it('should not open a login popup when a refresh fails with a network error', async () => {
    const createSession = jest.fn();
    const refreshSession = jest
      .fn()
      .mockRejectedValue(new AuthConnectionError('offline'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    await expect(
      manager.getSession({ scopes: new Set(['a']) }),
    ).rejects.toThrow('offline');
    expect(createSession).toHaveBeenCalledTimes(0);
  });

  it('should return undefined for an optional session when a refresh fails with a network error', async () => {
    const createSession = jest.fn();
    const refreshSession = jest
      .fn()
      .mockRejectedValue(new AuthConnectionError('offline'));
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    expect(await manager.getSession({ optional: true })).toBe(undefined);
    expect(createSession).toHaveBeenCalledTimes(0);
  });

  it('should keep the existing session on a transient network error and recover on the next call', async () => {
    const createSession = jest
      .fn()
      .mockResolvedValue({ scopes: new Set(['a']), expired: true });
    const refreshSession = jest
      .fn()
      .mockRejectedValueOnce(new Error('NOPE')) // seed a session via createSession
      .mockRejectedValueOnce(new AuthConnectionError('offline')) // transient failure
      .mockResolvedValue({ scopes: new Set(['a']), expired: false }); // recovery
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    const stateSubscriber = jest.fn();
    manager.sessionState$().subscribe(stateSubscriber);
    await Promise.resolve();

    // Seed a signed-in (but expired) session.
    await manager.getSession({ scopes: new Set(['a']) });
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
    ]);

    // Transient network error: no popup, error surfaced, session not wiped.
    await expect(
      manager.getSession({ scopes: new Set(['a']) }),
    ).rejects.toThrow('offline');
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
    ]);

    // Connectivity is back: the next call refreshes silently, no popup.
    const session = await manager.getSession({ scopes: new Set(['a']) });
    expect(session).toEqual({ scopes: new Set(['a']), expired: false });
    expect(createSession).toHaveBeenCalledTimes(1);
  });

  it('should not sign out on a transient network error for an optional request with missing scopes', async () => {
    const createSession = jest
      .fn()
      .mockResolvedValue({ scopes: new Set(['a']), expired: false });
    const refreshSession = jest
      .fn()
      .mockRejectedValueOnce(new Error('NOPE')) // seed a session via createSession
      .mockRejectedValue(new AuthConnectionError('offline')); // transient failure
    const manager = new RefreshingAuthSessionManager({
      connector: { createSession, refreshSession },
      ...defaultOptions,
    } as any);

    const stateSubscriber = jest.fn();
    manager.sessionState$().subscribe(stateSubscriber);
    await Promise.resolve();

    // Seed a signed-in session that only has scope 'a'.
    await manager.getSession({ scopes: new Set(['a']) });
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
    ]);

    // An optional request for a scope the session lacks hits the refresh path.
    // A transient failure there must not sign the user out.
    expect(
      await manager.getSession({ scopes: new Set(['b']), optional: true }),
    ).toBe(undefined);
    expect(createSession).toHaveBeenCalledTimes(1);
    expect(stateSubscriber.mock.calls).toEqual([
      [SessionState.SignedOut],
      [SessionState.SignedIn],
    ]);

    // The original session survived and is still usable.
    expect(await manager.getSession({ scopes: new Set(['a']) })).toEqual({
      scopes: new Set(['a']),
      expired: false,
    });
    expect(createSession).toHaveBeenCalledTimes(1);
  });

  describe('with a session channel', () => {
    it('should post refreshed and created sessions', async () => {
      const postMessage = jest.fn();
      global.BroadcastChannel = jest.fn().mockImplementation(() => ({
        postMessage,
        addEventListener() {},
        removeEventListener() {},
        close() {},
      }));

      const createSession = jest
        .fn()
        .mockResolvedValue({ scopes: new Set(['a', 'b']), expired: false });
      const refreshSession = jest
        .fn()
        .mockResolvedValueOnce({
          scopes: new Set(['a']),
          expired: false,
          id: 1,
        })
        .mockResolvedValueOnce({
          scopes: new Set(['a']),
          expired: false,
          id: 2,
        });
      const manager = new RefreshingAuthSessionManager({
        connector: { createSession, refreshSession },
        sessionChannel: 'test',
        ...defaultOptions,
      } as any);

      await manager.getSession({ scopes: new Set(['a']) });

      expect(global.BroadcastChannel).toHaveBeenCalledWith('test');
      expect(postMessage).toHaveBeenCalledTimes(1);
      expect(postMessage).toHaveBeenCalledWith({
        action: 'SESSION_UPDATED',
        payload: { scopes: new Set(['a']), expired: false, id: 1 },
      });

      await manager.getSession({ scopes: new Set(['b']) });

      expect(postMessage).toHaveBeenCalledTimes(3);
      expect(postMessage).toHaveBeenNthCalledWith(2, {
        action: 'SESSION_UPDATED',
        payload: { scopes: new Set(['a']), expired: false, id: 2 },
      });
      expect(postMessage).toHaveBeenNthCalledWith(3, {
        action: 'SESSION_UPDATED',
        payload: { scopes: new Set(['a', 'b']), expired: false },
      });
    });

    it('should adopt a received session with comparable scopes', async () => {
      let messageListener: undefined | ((params: any) => void) = undefined;
      global.BroadcastChannel = jest.fn().mockImplementation(() => ({
        postMessage() {},
        addEventListener: jest.fn().mockImplementation((type, listener) => {
          expect(type).toBe('message');
          messageListener = listener;
        }),
        removeEventListener() {},
        close() {},
      }));

      const refreshSession = jest
        .fn()
        .mockResolvedValue({ scopes: new Set(['a', 'b']), expired: false });
      const manager = new RefreshingAuthSessionManager({
        connector: { refreshSession },
        sessionChannel: 'test',
        ...defaultOptions,
      } as any);
      await manager.getSession({ scopes: new Set(['a', 'b']) });

      for (const scopes of [['a', 'b'], ['a', 'b', 'c'], ['a']]) {
        const session = { scopes: new Set(scopes), expired: false };
        messageListener!({
          data: { action: 'SESSION_UPDATED', payload: session },
        });
        expect(await manager.getSession({ scopes: new Set(['a']) })).toBe(
          session,
        );
      }
      expect(refreshSession).toHaveBeenCalledTimes(1);
    });

    it('should ignore a received session without holding one or with unrelated scopes', async () => {
      let messageListener: undefined | ((params: any) => void) = undefined;
      global.BroadcastChannel = jest.fn().mockImplementation(() => ({
        postMessage() {},
        addEventListener: jest.fn().mockImplementation((type, listener) => {
          expect(type).toBe('message');
          messageListener = listener;
        }),
        removeEventListener() {},
        close() {},
      }));

      const ownSession = {
        scopes: new Set(['User.Read', 'offline_access']),
        expired: false,
      };
      const refreshSession = jest.fn().mockResolvedValue(ownSession);
      const manager = new RefreshingAuthSessionManager({
        connector: { refreshSession },
        sessionChannel: 'test',
        ...defaultOptions,
      } as any);
      const stateSubscriber = jest.fn();
      manager.sessionState$().subscribe(stateSubscriber);
      await Promise.resolve();

      messageListener!({
        data: {
          action: 'SESSION_UPDATED',
          payload: {
            scopes: new Set(['User.Read', 'offline_access']),
            expired: false,
          },
        },
      });
      expect(stateSubscriber.mock.calls).toEqual([[SessionState.SignedOut]]);
      expect(await manager.getSession({ scopes: new Set(['User.Read']) })).toBe(
        ownSession,
      );
      expect(refreshSession).toHaveBeenCalledTimes(1);

      messageListener!({
        data: {
          action: 'SESSION_UPDATED',
          payload: {
            scopes: new Set(['azure-resource/scope', 'offline_access']),
            expired: false,
          },
        },
      });
      expect(await manager.getSession({ scopes: new Set(['User.Read']) })).toBe(
        ownSession,
      );
      expect(refreshSession).toHaveBeenCalledTimes(1);
    });
  });
});
