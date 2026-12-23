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

import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/frontend-plugin-api';
import { ResponseError } from '@backstage/errors';
import { JsonObject } from '@backstage/types';
import {
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser';
import useAsync from 'react-use/esm/useAsync';
import useAsyncFn from 'react-use/esm/useAsyncFn';

export type Approval = {
  id: string;
  status: 'pending' | 'approved' | 'declined';
  userEntityRef: string;
  clientId: string;
  serverName: string;
  toolName: string;
  input: JsonObject;
};

export function useApproval(approvalId: string) {
  const fetchApi = useApi(fetchApiRef);
  const discoveryApi = useApi(discoveryApiRef);

  const request = async (path: string, body?: unknown) => {
    const baseUrl = await discoveryApi.getBaseUrl('mcp-actions');
    const response = await fetchApi.fetch(
      `${baseUrl}/approvals/${encodeURIComponent(approvalId)}${path}`,
      path
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body ?? {}),
          }
        : undefined,
    );
    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }
    return response;
  };

  const approval = useAsync(
    async (): Promise<Approval> => (await request('')).json(),
    [approvalId],
  );

  const [decision, decide] = useAsyncFn(
    async (status: 'approved' | 'declined') => {
      if (status === 'declined') {
        await request('/decline');
        return status;
      }
      const { type, options } = await (await request('/challenge')).json();
      await request(
        '/approve',
        type === 'register'
          ? await startRegistration({ optionsJSON: options })
          : await startAuthentication({ optionsJSON: options }),
      );
      return status;
    },
    [approvalId],
  );

  return { approval, decision, decide };
}
