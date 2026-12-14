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

const mockCreate = jest.fn();
jest.mock('@backstage/cli-node', () => ({
  CliAuth: { create: (...args: unknown[]) => mockCreate(...args) },
}));

import { ResponseError } from '@backstage/errors';
import { resolveAuth } from './resolveAuth';

const responseError = async (status: number, statusText: string) =>
  ResponseError.fromResponse(
    new Response('failed', {
      status,
      statusText,
    }),
  );

describe('resolveAuth', () => {
  it('returns the base URL and token for the selected instance; points at auth login when there is no usable login', async () => {
    // returns the base URL and token for the selected instance
    await (async () => {
      mockCreate.mockResolvedValue({
        getBaseUrl: () => 'https://backstage.example.com',
        getAccessToken: async () => 'tok',
      });
      await expect(resolveAuth('prod')).resolves.toEqual({
        baseUrl: 'https://backstage.example.com',
        accessToken: 'tok',
      });
      expect(mockCreate).toHaveBeenCalledWith({ instanceName: 'prod' });
    })();

    // points at auth login when there is no usable login
    await (async () => {
      mockCreate.mockRejectedValue(new Error('No instances found'));
      await expect(resolveAuth()).rejects.toThrow(
        /No instances found.*backstage-cli auth login/,
      );
      mockCreate.mockResolvedValue({
        getBaseUrl: () => 'https://backstage.example.com',
        getAccessToken: async () => {
          throw new Error(
            'No access token found. Run "auth login" to authenticate.',
          );
        },
      });
      await expect(resolveAuth()).rejects.toThrow(
        /No access token found.*backstage-cli auth login/,
      );
      // an expired or revoked refresh token is refused by the token endpoint
      const refused = await ResponseError.fromResponse(
        new Response(
          JSON.stringify({
            error: { name: 'Error', message: 'invalid_grant' },
          }),
          { status: 400, headers: { 'content-type': 'application/json' } },
        ),
      );
      mockCreate.mockResolvedValue({
        getBaseUrl: () => 'https://backstage.example.com',
        getAccessToken: async () => {
          throw refused;
        },
      });
      await expect(resolveAuth()).rejects.toThrow(
        /Request failed with 400.*backstage-cli auth login/,
      );
    })();

    // points at auth login when the token endpoint rejected the token, the
    // expired or revoked refresh token case
    await (async () => {
      for (const [status, statusText] of [
        [400, 'Bad Request'],
        [401, 'Unauthorized'],
        [403, 'Forbidden'],
      ] as const) {
        mockCreate.mockResolvedValue({
          getBaseUrl: () => 'https://backstage.example.com',
          getAccessToken: async () => {
            throw await responseError(status, statusText);
          },
        });
        await expect(resolveAuth()).rejects.toThrow(
          new RegExp(
            `Request failed with ${status} ${statusText}.*backstage-cli auth login`,
          ),
        );
      }
    })();

    // surfaces server and network errors with their own message, without the
    // login hint
    await (async () => {
      mockCreate.mockResolvedValue({
        getBaseUrl: () => 'https://backstage.example.com',
        getAccessToken: async () => {
          throw await responseError(500, 'Internal Server Error');
        },
      });
      const serverError = await resolveAuth().catch(e => e);
      expect(serverError).toBeInstanceOf(ResponseError);
      expect(serverError.message).toBe(
        'Request failed with 500 Internal Server Error',
      );

      mockCreate.mockResolvedValue({
        getBaseUrl: () => 'https://backstage.example.com',
        getAccessToken: async () => {
          throw new TypeError('fetch failed');
        },
      });
      const networkError = await resolveAuth().catch(e => e);
      expect(networkError).toBeInstanceOf(TypeError);
      expect(networkError.message).toBe('fetch failed');
    })();
  });
});
