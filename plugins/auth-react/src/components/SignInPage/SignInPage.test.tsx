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

import { StrictMode } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  coreApis,
  githubAuthApiRef,
  IdentityApi,
} from '@backstage/frontend-plugin-api';
import {
  mockApis,
  registerMswTestHooks,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { SignInPage, SignInPageProps } from './SignInPage';

const provider = {
  id: 'github',
  title: 'GitHub',
  message: 'Use GitHub',
  apiRef: githubAuthApiRef,
};
const lastSeenKey = '@backstage/autologout:lastSeenOnline';
const redirectKey = '@backstage/auth-react:SignInPage:redirect';
const providerKey = '@backstage/core:SignInPage:provider';
const identity = {
  type: 'user',
  userEntityRef: 'user:default/test',
  ownershipEntityRefs: [],
};
const session = { token: 'a.e30.c', identity };

describe('SignInPage', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);
  const auth = {
    getBackstageIdentity: jest.fn(),
    getProfile: jest.fn(),
    signOut: jest.fn(),
  };
  const captureEvent = jest.fn();
  const post = jest.fn();
  const onSignInSuccess = jest.fn<void, [IdentityApi]>();

  function renderPage(props: SignInPageProps, path = '/', redirect = false) {
    return renderInTestApp(
      <StrictMode>
        <SignInPage {...props} />
      </StrictMode>,
      {
        initialRouteEntries: [path],
        config: {
          enableExperimentalRedirectFlow: redirect,
          app: { title: 'Test portal', baseUrl: 'http://localhost' },
        },
        apis: [
          [coreApis.analytics, { captureEvent }],
          [coreApis.error, { post }],
          [
            coreApis.discovery,
            mockApis.discovery({ baseUrl: 'http://example.com' }),
          ],
          [githubAuthApiRef, auth],
        ],
      },
    );
  }

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    jest.resetAllMocks();
    auth.getProfile.mockResolvedValue({ displayName: 'Test' });
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('checks a single provider, opens one popup and refreshes credentials after unmount', async () => {
    localStorage.setItem(lastSeenKey, 'old');
    auth.getBackstageIdentity
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(session)
      .mockResolvedValue({ ...session, token: 'fresh' });
    const { unmount } = renderPage({ provider, auto: true, onSignInSuccess });
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
    expect(auth.getBackstageIdentity.mock.calls).toEqual([
      [{ optional: true }],
      [{ instantPopup: true }],
    ]);
    unmount();
    const [api] = onSignInSuccess.mock.calls[0];
    await expect(api.getProfileInfo()).resolves.toEqual({
      displayName: 'Test',
    });
    await expect(api.getBackstageIdentity()).resolves.toEqual(identity);
    await expect(api.getCredentials()).resolves.toEqual({ token: 'fresh' });
    await api.signOut();
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(captureEvent).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'signIn', subject: 'success' }),
    );
    expect(captureEvent).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'signOut', subject: 'success' }),
    );
  });

  it('resets inactivity once when returning from an interactive redirect', async () => {
    localStorage.setItem(lastSeenKey, 'old');
    auth.getBackstageIdentity
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockResolvedValue(session);
    const props = { provider, auto: true, onSignInSuccess };
    const first = renderPage(props, '/', true);
    await waitFor(() =>
      expect(sessionStorage.getItem(redirectKey)).toBe('github'),
    );
    first.unmount();
    expect(localStorage.getItem(lastSeenKey)).toBe('old');
    const returned = renderPage(props, '/', true);
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
    expect(sessionStorage.getItem(redirectKey)).toBeNull();
    returned.unmount();
    localStorage.setItem(lastSeenKey, 'active');
    renderPage(props, '/', true);
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(2));
    expect(localStorage.getItem(lastSeenKey)).toBe('active');
  });

  it('suppresses automatic popups after a redirect error and allows manual retry', async () => {
    sessionStorage.setItem(redirectKey, 'github');
    localStorage.setItem(lastSeenKey, 'old');
    auth.getBackstageIdentity
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(session);
    renderPage(
      {
        provider,
        auto: true,
        onSignInSuccess,
        ErrorComponent: ({ error }) => <p>Oops {error?.message}</p>,
      },
      '/?error=denied',
    );
    expect(await screen.findByText('Oops denied')).toBeInTheDocument();
    expect(sessionStorage.getItem(redirectKey)).toBeNull();
    expect(localStorage.getItem(lastSeenKey)).toBe('old');
    expect(auth.getBackstageIdentity).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
  });

  it('remembers a provider before redirect, restores its session and forgets it on sign-out', async () => {
    localStorage.setItem(lastSeenKey, 'old');
    const props: SignInPageProps = {
      providers: [provider, 'guest'],
      onSignInSuccess,
      title: 'Welcome',
    };
    auth.getBackstageIdentity.mockImplementation(async () => {
      expect(localStorage.getItem(providerKey)).toBe('github');
      return session;
    });
    const { unmount } = renderPage(props);
    expect(await screen.findByText('Welcome')).toBeInTheDocument();
    expect(auth.getBackstageIdentity).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
    unmount();
    localStorage.setItem(lastSeenKey, 'active');
    sessionStorage.setItem(redirectKey, 'other-provider');
    renderPage(props);
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(2));
    expect(auth.getBackstageIdentity).toHaveBeenLastCalledWith({
      optional: true,
    });
    expect(localStorage.getItem(lastSeenKey)).toBe('active');
    expect(sessionStorage.getItem(redirectKey)).toBeNull();
    const [api] = onSignInSuccess.mock.calls[1];
    auth.signOut.mockRejectedValueOnce(new Error('Offline'));
    await expect(api.signOut()).rejects.toThrow('Offline');
    expect(localStorage.getItem(lastSeenKey)).toBe('active');
    await api.signOut();
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
    expect(localStorage.getItem(providerKey)).toBeNull();
  });

  it('distinguishes provider buttons by name for assistive technology', async () => {
    renderPage({
      providers: [provider, { ...provider, id: 'work', title: 'Work' }],
      onSignInSuccess,
    });
    expect(
      await screen.findByRole('button', { name: 'Sign In (GitHub)' }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Sign In (Work)' }),
    ).toBeEnabled();
  });

  it('clears failed sessions and reports failures through the error API', async () => {
    localStorage.setItem(providerKey, 'github');
    auth.getBackstageIdentity.mockRejectedValue(new Error('expired'));
    renderPage({ providers: [provider], onSignInSuccess });
    await screen.findByRole('button', { name: 'Sign In' });
    expect(post).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(providerKey)).toBeNull();
    expect(onSignInSuccess).not.toHaveBeenCalled();
  });

  it('allows another attempt after a rejected popup and shows provider errors inline', async () => {
    auth.getBackstageIdentity
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(
        Object.assign(new Error('Closed'), { name: 'PopupRejectedError' }),
      )
      .mockRejectedValueOnce(new Error('Unable to sign in'));
    renderPage({ provider, onSignInSuccess });
    const button = await screen.findByRole('button', { name: 'Sign In' });
    await userEvent.click(button);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to sign in',
    );
    expect(onSignInSuccess).not.toHaveBeenCalled();
  });

  it('allows manual sign-in when provider storage is unavailable', async () => {
    const blocked = (key: string) => {
      if (key === providerKey) {
        throw new Error('Storage unavailable');
      }
      return null;
    };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
    auth.getBackstageIdentity.mockResolvedValue(session);
    renderPage({ providers: [provider], onSignInSuccess });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Sign In' }),
    );
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    await onSignInSuccess.mock.calls[0][0].signOut();
    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });

  it('hands off the guest session to the app', async () => {
    localStorage.setItem(lastSeenKey, 'old');
    worker.use(
      http.get('http://example.com/api/auth/guest/refresh', () =>
        HttpResponse.json({ profile: {}, backstageIdentity: session }),
      ),
    );
    const { unmount } = renderPage({ providers: ['guest'], onSignInSuccess });
    await userEvent.click(await screen.findByRole('button', { name: 'Enter' }));
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
    unmount();
    const [api] = onSignInSuccess.mock.calls[0];
    await expect(api.getCredentials()).resolves.toEqual({
      token: session.token,
    });
    await api.signOut();
    await expect(api.getCredentials()).rejects.toThrow();
  });

  it('requires confirmation before falling back to a legacy guest session', async () => {
    worker.use(
      http.get('http://example.com/api/auth/guest/refresh', () =>
        HttpResponse.json({}, { status: 404 }),
      ),
    );
    jest
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    renderPage({ providers: ['guest'], onSignInSuccess });
    const enter = await screen.findByRole('button', { name: 'Enter' });
    await userEvent.click(enter);
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    expect(onSignInSuccess).not.toHaveBeenCalled();
    await userEvent.click(enter);
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem('enableLegacyGuestToken')).toBe('true');
    await expect(
      onSignInSuccess.mock.calls[0][0].getBackstageIdentity(),
    ).resolves.toMatchObject({ userEntityRef: 'user:default/guest' });
  });

  it('keeps the legacy guest preference until the user accepts the backend session', async () => {
    localStorage.setItem(providerKey, 'guest');
    localStorage.setItem('enableLegacyGuestToken', 'true');
    worker.use(
      http.get('http://example.com/api/auth/guest/refresh', () =>
        HttpResponse.json({ profile: {}, backstageIdentity: session }),
      ),
    );
    const confirm = jest
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const { unmount } = renderPage({ providers: ['guest'], onSignInSuccess });
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem('enableLegacyGuestToken')).toBe('true');
    await expect(
      onSignInSuccess.mock.calls[0][0].getCredentials(),
    ).resolves.toEqual({});
    unmount();
    renderPage({ providers: ['guest'], onSignInSuccess });
    await waitFor(() => expect(onSignInSuccess).toHaveBeenCalledTimes(2));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem('enableLegacyGuestToken')).toBeNull();
    await expect(
      onSignInSuccess.mock.calls[1][0].getCredentials(),
    ).resolves.toEqual({
      token: session.token,
    });
  });

  it('validates the custom token without persisting credentials', async () => {
    localStorage.setItem(lastSeenKey, 'old');
    renderPage({ providers: ['custom'], onSignInSuccess });
    const submit = await screen.findByRole('button', { name: 'Continue' });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/User ID/), {
      target: { value: 'tester' },
    });
    expect(submit).toBeEnabled();
    const input = screen.getByLabelText(/ID Token/);
    fireEvent.change(input, { target: { value: 'invalid' } });
    expect(submit).toBeDisabled();
    expect(await screen.findByText(/Token is not a valid/)).toBeInTheDocument();
    const token = `a.${btoa(
      JSON.stringify({ sub: 'user:default/test', ent: ['group:default/team'] }),
    ).replace(/=+$/, '')}.c`;
    fireEvent.change(input, { target: { value: token } });
    await userEvent.click(submit);
    expect(localStorage.getItem(lastSeenKey)).toBeNull();
    expect(submit).toBeDisabled();
    expect(localStorage.getItem(providerKey)).toBeNull();
    expect(onSignInSuccess).toHaveBeenCalledTimes(1);
    const [api] = onSignInSuccess.mock.calls[0];
    await expect(api.getBackstageIdentity()).resolves.toEqual({
      ...identity,
      ownershipEntityRefs: ['group:default/team'],
    });
    await expect(api.getCredentials()).resolves.toEqual({ token });
    expect(JSON.stringify(localStorage)).not.toContain(token);
    await api.signOut();
    expect(localStorage.getItem(providerKey)).toBeNull();
  });
});
