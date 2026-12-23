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

import { AuditorService, HttpAuthService } from '@backstage/backend-plugin-api';
import { NotAllowedError, toError } from '@backstage/errors';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import type { Request, Router } from 'express';
import PromiseRouter from 'express-promise-router';
import { Approval, ApprovalStore, Passkey } from './ApprovalStore';
import { getTokenClientId } from './getTokenClientId';

export function createApprovalRouter({
  store,
  httpAuth,
  auditor,
  appBaseUrl,
}: {
  store: ApprovalStore;
  httpAuth: HttpAuthService;
  auditor: AuditorService;
  appBaseUrl: string;
}): Router {
  const { hostname: rpID, origin } = new URL(appBaseUrl);

  const getApproval = async (req: Request): Promise<Approval> => {
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    if (getTokenClientId(req) !== undefined) {
      throw new NotAllowedError(
        'Tool calls can only be approved in the Backstage app',
      );
    }
    return store.get(req.params.id, credentials.principal.userEntityRef);
  };

  const verifyPasskey = async (
    approval: Approval,
    response: any,
  ): Promise<{ passkey: Passkey; registered: boolean }> => {
    if (!approval.challenge) {
      throw new Error('No passkey challenge was issued for this approval');
    }
    const expected = {
      expectedChallenge: approval.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    };
    const passkey = await store.getPasskey(approval.userEntityRef);

    if (!passkey) {
      const { verified, registrationInfo } = await verifyRegistrationResponse({
        ...expected,
        response,
      });
      if (!verified) {
        throw new Error('Passkey registration was not verified');
      }
      const { id, publicKey, counter } = registrationInfo.credential;
      return {
        passkey: {
          credentialId: id,
          publicKey: Buffer.from(publicKey).toString('base64url'),
          counter,
        },
        registered: true,
      };
    }

    if (response?.id !== passkey.credentialId) {
      throw new Error('The passkey does not belong to this user');
    }
    const { verified, authenticationInfo } = await verifyAuthenticationResponse(
      {
        ...expected,
        response,
        credential: {
          id: passkey.credentialId,
          publicKey: new Uint8Array(
            Buffer.from(passkey.publicKey, 'base64url'),
          ),
          counter: passkey.counter,
        },
      },
    );
    if (!verified) {
      throw new Error('The passkey signature is invalid');
    }
    return {
      passkey: { ...passkey, counter: authenticationInfo.newCounter },
      registered: false,
    };
  };

  const audited = async (
    req: Request,
    approval: Approval,
    actionType: 'approve' | 'decline',
    fn: () => Promise<{ passkeyRegistered: boolean } | void>,
  ) => {
    const event = await auditor.createEvent({
      eventId: 'tool-approval',
      severityLevel: 'medium',
      request: req,
      meta: {
        actionType,
        approvalId: approval.id,
        toolName: approval.toolName,
        clientId: approval.clientId,
      },
    });
    let meta;
    try {
      meta = await fn();
    } catch (error) {
      await event.fail({ error: toError(error) });
      throw error;
    }
    await event.success(meta ? { meta } : undefined);
  };

  const router = PromiseRouter();

  router.get('/:id', async (req, res) => {
    const { challenge: _, ...approval } = await getApproval(req);
    res.json(approval);
  });

  // The first approval of a user also registers the passkey
  router.post('/:id/challenge', async (req, res) => {
    const approval = await getApproval(req);
    const passkey = await store.getPasskey(approval.userEntityRef);

    const challenge = passkey
      ? {
          type: 'authenticate',
          options: await generateAuthenticationOptions({
            rpID,
            allowCredentials: [{ id: passkey.credentialId }],
            userVerification: 'required',
          }),
        }
      : {
          type: 'register',
          options: await generateRegistrationOptions({
            rpID,
            rpName: 'Backstage',
            userName: approval.userEntityRef,
            authenticatorSelection: { userVerification: 'required' },
          }),
        };

    await store.setChallenge(approval.id, challenge.options.challenge);
    res.json(challenge);
  });

  router.post('/:id/approve', async (req, res) => {
    const approval = await getApproval(req);
    await audited(req, approval, 'approve', async () => {
      let verified;
      try {
        verified = await verifyPasskey(approval, req.body);
      } catch (error) {
        // The library throws plain errors for invalid client input
        throw new NotAllowedError('Passkey verification failed', error);
      }
      await store.approve(approval, verified.passkey);
      return { passkeyRegistered: verified.registered };
    });
    res.status(204).end();
  });

  router.post('/:id/decline', async (req, res) => {
    const approval = await getApproval(req);
    await audited(req, approval, 'decline', () => store.decline(approval.id));
    res.status(204).end();
  });

  return router;
}
