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

import { discoveryApiRef, fetchApiRef } from '@backstage/frontend-plugin-api';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { ApprovalPage } from './ApprovalPage';

// The browser API for passkeys does not exist in jsdom
jest.mock('@simplewebauthn/browser');

const approval = {
  id: 'id-1',
  status: 'pending',
  userEntityRef: 'user:default/ada',
  clientId: 'https://client.example.com/client.json',
  serverName: 'My Backstage',
  toolName: 'local.deploy',
  input: { service: 'checkout', replicas: 3, note: 'a\u202Eb\u{E0001}' },
};

const render = async (challengeType = 'authenticate') => {
  const fetch = jest.fn(async (url: string, _init?: RequestInit) => {
    if (url.endsWith('/id-1')) {
      return Response.json(approval);
    }
    if (url.endsWith('/challenge')) {
      return Response.json({
        type: challengeType,
        options: { challenge: 'c' },
      });
    }
    return new Response(null, { status: 204 });
  });
  await renderInTestApp(
    <TestApiProvider
      apis={[
        [fetchApiRef, { fetch: fetch as any }],
        [discoveryApiRef, { getBaseUrl: async id => `http://backend/${id}` }],
      ]}
    >
      <Routes>
        <Route path="/approvals/:approvalId" element={<ApprovalPage />} />
      </Routes>
    </TestApiProvider>,
    { routeEntries: ['/approvals/id-1'] },
  );
  return fetch;
};

describe('ApprovalPage', () => {
  beforeEach(() => jest.resetAllMocks());

  it('shows the full call, and approves it with the passkey', async () => {
    jest.mocked(startAuthentication).mockResolvedValue({ id: 'key' } as any);
    const fetch = await render();

    expect(await screen.findByText('Approve this tool call?')).toBeVisible();
    for (const text of [
      'My Backstage',
      'local.deploy',
      'https://client.example.com/client.json',
      'user:default/ada',
      'Arguments (3)',
      '"checkout"',
      '"a\\u202eb\\udb40\\udc01"',
      '3',
    ]) {
      expect(screen.getByText(text)).toBeVisible();
    }

    await userEvent.click(
      screen.getByRole('button', { name: 'Approve with passkey' }),
    );
    expect(await screen.findByText('Tool call approved')).toBeVisible();
    expect(fetch).toHaveBeenLastCalledWith(
      'http://backend/mcp-actions/approvals/id-1/approve',
      expect.objectContaining({ body: '{"id":"key"}' }),
    );
  });

  it('stays open when the passkey prompt fails, and can decline', async () => {
    jest.mocked(startRegistration).mockRejectedValue(new Error('Cancelled'));
    const fetch = await render('register');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Approve with passkey' }),
    );
    expect(await screen.findByText('Cancelled')).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Decline' }));
    expect(await screen.findByText('Tool call declined')).toBeVisible();
    expect(fetch).not.toHaveBeenCalledWith(
      expect.stringContaining('/approve'),
      expect.anything(),
    );
  });
});
