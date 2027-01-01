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

import { StrictMode, useState } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  mockApis,
  registerMswTestHooks,
  TestApiProvider,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { ProxiedSignInPage, ProxiedSignInPageProps } from './ProxiedSignInPage';
import { coreApis } from '@backstage/frontend-plugin-api';

describe('ProxiedSignInPage', () => {
  const lastSeenKey = '@backstage/autologout:lastSeenOnline';
  const worker = setupServer();
  registerMswTestHooks(worker);

  const renderPage = (
    ErrorComponent?: ProxiedSignInPageProps['ErrorComponent'],
  ) => {
    const onSignInSuccess = jest.fn();
    const { unmount } = renderInTestApp(
      <TestApiProvider
        apis={[
          [
            coreApis.discovery,
            mockApis.discovery({ baseUrl: 'http://example.com' }),
          ],
        ]}
      >
        <StrictMode>
          <ProxiedSignInPage
            onSignInSuccess={onSignInSuccess}
            provider="test"
            ErrorComponent={ErrorComponent}
            headers={async () => ({ 'X-Provider': 'example' })}
          />
        </StrictMode>
      </TestApiProvider>,
    );
    return { onSignInSuccess, unmount };
  };

  const rejectSignIn = http.get(
    'http://example.com/api/auth/test/refresh',
    () => HttpResponse.json({}, { status: 401 }),
  );

  const session = {
    profile: {
      email: 'e',
      displayName: 'd',
      picture: 'p',
    },
    backstageIdentity: {
      token: 'a.e30.c',
      identity: {
        type: 'user',
        userEntityRef: 'k:ns/ue',
        ownershipEntityRefs: ['k:ns/oe'],
      },
    },
  };

  it('uses the latest headers and callback without restarting sign-in', async () => {
    const providers: (string | null)[] = [];
    const initial = jest.fn();
    const latest = jest.fn();
    let finishDiscovery: () => void;
    const discovery = new Promise<string>(resolve => {
      finishDiscovery = () => resolve('http://example.com/api/auth');
    });
    const getBaseUrl = jest.fn().mockReturnValue(discovery);
    worker.use(
      http.get('http://example.com/api/auth/test/refresh', ({ request }) => {
        providers.push(request.headers.get('X-Provider'));
        // Return an expired token so the next credential lookup refreshes it.
        return HttpResponse.json({
          ...session,
          backstageIdentity: {
            ...session.backstageIdentity,
            token: `a.${btoa(JSON.stringify({ exp: 0 }))}.c`,
          },
        });
      }),
    );

    function Page() {
      const [providerHeader, setProviderHeader] = useState('initial');
      return (
        <>
          <button
            onClick={() =>
              setProviderHeader(
                providerHeader === 'initial' ? 'updated' : 'refreshed',
              )
            }
          >
            Change header
          </button>
          <ProxiedSignInPage
            provider="test"
            headers={{ 'X-Provider': providerHeader }}
            onSignInSuccess={providerHeader === 'initial' ? initial : latest}
          />
        </>
      );
    }

    renderInTestApp(<Page />, { apis: [[coreApis.discovery, { getBaseUrl }]] });
    const changeHeader = await screen.findByRole('button', {
      name: 'Change header',
    });
    expect(getBaseUrl).toHaveBeenCalledTimes(1);
    fireEvent.click(changeHeader);
    finishDiscovery!();
    await waitFor(() => expect(latest).toHaveBeenCalledTimes(1));
    expect(initial).not.toHaveBeenCalled();
    expect(getBaseUrl).toHaveBeenCalledTimes(1);

    fireEvent.click(changeHeader);
    await latest.mock.calls[0][0].getCredentials();
    expect(providers).toEqual(['updated', 'refreshed']);
    expect(latest).toHaveBeenCalledTimes(1);
  });

  it('preserves activity on restore and clears it on sign-out', async () => {
    localStorage.setItem(lastSeenKey, 'active');
    worker.use(
      http.get('http://example.com/api/auth/test/refresh', ({ request }) => {
        expect(request.headers.get('X-Provider')).toBe('example');
        return HttpResponse.json(session);
      }),
    );

    const { onSignInSuccess, unmount } = renderPage();
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    unmount();
    await expect(
      onSignInSuccess.mock.calls[0][0].getCredentials(),
    ).resolves.toEqual({ token: 'a.e30.c' });
    expect(localStorage.getItem(lastSeenKey)).toBe('active');
    await onSignInSuccess.mock.calls[0][0].signOut();
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
  });

  it('aborts pending sign-in when the page unmounts', async () => {
    localStorage.setItem(lastSeenKey, 'active');
    let signal: AbortSignal | undefined;
    worker.use(
      http.get(
        'http://example.com/api/auth/test/refresh',
        async ({ request }) => {
          signal = request.signal;
          await new Promise(resolve =>
            request.signal.addEventListener('abort', resolve),
          );
          return HttpResponse.json({}, { status: 401 });
        },
      ),
    );

    const { onSignInSuccess, unmount } = renderPage();
    await waitFor(() => expect(signal?.aborted).toBe(false));
    unmount();
    expect(signal?.aborted).toBe(true);
    expect(localStorage.getItem(lastSeenKey)).toBe('active');
    localStorage.removeItem(lastSeenKey);
    expect(onSignInSuccess).not.toHaveBeenCalled();
  });

  it('shows the sign-in error in an alert', async () => {
    worker.use(rejectSignIn);
    renderPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('You do not appear to be signed in');
    expect(alert).toHaveTextContent('Request failed with 401 Unauthorized');
  });

  it('allows a custom error component', async () => {
    worker.use(rejectSignIn);
    renderPage(({ error }) => (
      <h1>Failed to authenticate: {error?.message}</h1>
    ));

    expect(await screen.findByRole('heading')).toHaveTextContent(
      'Failed to authenticate: Request failed with 401 Unauthorized',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
