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

import { ConfigReader } from '@backstage/config';
import { waitFor } from '@testing-library/react';
import { DefaultAuthConnector } from '../../../lib/AuthConnector/DefaultAuthConnector';
import { PendingOAuthRequest } from '@backstage/core-plugin-api';
import { OAuthRequestManager } from './OAuthRequestManager';

describe('OAuthRequestManager', () => {
  it('should forward a requests', async () => {
    const manager = new OAuthRequestManager();

    const reqSpy = jest.fn();
    manager.authRequest$().subscribe(reqSpy);

    const requester = manager.createAuthRequester({
      provider: {
        id: 'my-provider',
        title: 'My Provider',
        icon: () => null,
      },
      onAuthRequest: async () => 'hello',
    });

    expect(reqSpy).toHaveBeenCalledTimes(0);
    await 'a tick';
    expect(reqSpy).toHaveBeenCalledTimes(1);
    expect(reqSpy).toHaveBeenLastCalledWith([]);

    const req = requester(new Set(['my-scope']));

    expect(reqSpy).toHaveBeenCalledTimes(2);
    expect(reqSpy).toHaveBeenLastCalledWith([
      expect.objectContaining({
        reject: expect.any(Function),
        trigger: expect.any(Function),
      }),
    ]);

    await expect(Promise.race([req, Promise.resolve('not yet')])).resolves.toBe(
      'not yet',
    );

    const [request] = reqSpy.mock.calls[1][0];
    request.trigger();

    await expect(req).resolves.toBe('hello');
  });

  it('ignores a rejected popup that completes during a new login', async () => {
    const manager = new OAuthRequestManager();
    const connector = new DefaultAuthConnector({
      configApi: new ConfigReader({}),
      discoveryApi: { getBaseUrl: async () => 'https://auth.example.com' },
      environment: 'production',
      provider: { id: 'my-provider', title: 'My Provider', icon: null },
      oauthRequestApi: manager,
    });
    const popups: Window[] = [];
    const open = jest.spyOn(window, 'open').mockImplementation((_, target) => {
      // Browsers reuse a named window if the previous popup is still open.
      const popup =
        target === '_blank' || !popups.length
          ? ({ closed: false } as Window)
          : popups[0];
      popups.push(popup);
      return popup;
    });
    const respond = (source: Window, response: string) => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source,
          origin: 'https://auth.example.com',
          data: { type: 'authorization_response', response },
        }),
      );
    };
    let pending: PendingOAuthRequest[] = [];
    manager.authRequest$().subscribe(requests => {
      pending = requests;
    });
    await 'a tick';

    try {
      const first = connector.createSession({ scopes: new Set(['my-scope']) });
      const oldRequest = pending[0];
      const oldLogin = oldRequest.trigger();
      await waitFor(() => expect(popups).toHaveLength(1));
      oldRequest.reject();
      await expect(first).rejects.toMatchObject({ name: 'RejectedError' });

      const second = connector.createSession({ scopes: new Set(['my-scope']) });
      const newRequest = pending[0];
      const newLogin = newRequest.trigger();
      await waitFor(() => expect(popups).toHaveLength(2));
      respond(popups[0], 'stale session');
      await oldLogin;
      expect(pending).toEqual([newRequest]);

      respond(popups[1], 'new session');
      await newLogin;
      await expect(second).resolves.toBe('new session');
      expect(pending).toEqual([]);
    } finally {
      open.mockRestore();
    }
  });
});
