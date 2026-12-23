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
import express from 'express';
import { parseEntityChangeRefs } from '../../database/operations/changes/entityRefs';
import { EntityChangeSubscription } from '../../database/operations/changes/subscriptions';
import { createOpenApiRouter } from '../../schema/openapi';
import { encodeEntityChangesCursor, parseEntityChangesFrom } from './cursor';
import { EntityChangesService } from './EntityChangesService';

const DEFAULT_LIMIT = 100;

/**
 * Binds the experimental entity change endpoints.
 */
export function bindEntityChangesRoutes(
  router: Awaited<ReturnType<typeof createOpenApiRouter>>,
  options: {
    entityChanges: EntityChangesService;
    httpAuth: HttpAuthService;
    auditor: AuditorService;
  },
) {
  const { entityChanges, httpAuth, auditor } = options;

  // Records an audit event around a call. Waiting for new data happens after
  // the call returns, so it isn't part of the event.
  async function audited<T>(
    req: express.Request,
    event: {
      eventId: 'entity-changes-fetch' | 'entity-changes-subscription';
      actionType: 'read' | 'upsert' | 'ack' | 'nack' | 'delete';
      subscriptionId?: string;
    },
    fn: () => Promise<T>,
    successMeta?: (result: T) => { subscriptionId: string },
  ): Promise<T> {
    const mutating =
      event.actionType === 'upsert' || event.actionType === 'delete';
    const auditorEvent = await auditor.createEvent({
      eventId: event.eventId,
      severityLevel: mutating ? 'medium' : 'low',
      request: req,
      meta: {
        actionType: event.actionType,
        ...(event.subscriptionId !== undefined && {
          subscriptionId: event.subscriptionId,
        }),
      },
    });
    try {
      const result = await fn();
      await auditorEvent?.success(successMeta && { meta: successMeta(result) });
      return result;
    } catch (error) {
      await auditorEvent?.fail({ error });
      throw error;
    }
  }

  router
    .post('/entities/changes', async (req, res) => {
      const body = req.body;
      const result = await audited(
        req,
        { eventId: 'entity-changes-fetch', actionType: 'read' },
        async () =>
          entityChanges.readChanges({
            from: parseEntityChangesFrom(body.from),
            entityRefs: parseEntityChangeRefs(body.entityRefs),
            limit: body.limit ?? DEFAULT_LIMIT,
            block: body.block ?? false,
            credentials: await httpAuth.credentials(req),
            signal: abortOnDisconnect(res),
          }),
      );

      const pageInfo = {
        cursor: encodeEntityChangesCursor(result.next),
        ...(result.filtered && { filtered: true }),
      };

      res.setHeader('Cache-Control', 'no-store');
      if (result.type === 'data') {
        res.json({
          items: result.entityRefs.map(entityRef => ({ entityRef })),
          pageInfo,
        });
      } else {
        await respondAfterWait(res, result.wait, { pageInfo });
      }
    })
    .post('/entities/changes/subscriptions', async (req, res) => {
      const body = req.body ?? {};
      const subscription = await audited(
        req,
        {
          eventId: 'entity-changes-subscription',
          actionType: 'upsert',
          subscriptionId: body.subscriptionId,
        },
        async () =>
          entityChanges.upsertSubscription({
            subscriptionId: body.subscriptionId,
            from:
              body.from === undefined
                ? undefined
                : parseEntityChangesFrom(body.from),
            entityRefs: parseEntityChangeRefs(body.entityRefs),
            credentials: await httpAuth.credentials(req),
          }),
        // The ID is generated when the request doesn't name one
        result => ({ subscriptionId: result.subscriptionId }),
      );
      res.json({ subscription: toResponseSubscription(subscription) });
    })
    .post(
      '/entities/changes/subscriptions/:subscriptionId/read',
      async (req, res) => {
        const body = req.body ?? {};
        const result = await audited(
          req,
          {
            eventId: 'entity-changes-subscription',
            actionType: 'read',
            subscriptionId: req.params.subscriptionId,
          },
          async () =>
            entityChanges.readSubscription({
              subscriptionId: req.params.subscriptionId,
              limit: body.limit ?? DEFAULT_LIMIT,
              block: body.block ?? false,
              credentials: await httpAuth.credentials(req),
              signal: abortOnDisconnect(res),
            }),
        );

        res.setHeader('Cache-Control', 'no-store');
        if (result.type === 'data') {
          res.json({
            items: result.entityRefs.map(entityRef => ({ entityRef })),
            ...(result.ackId && { ackId: result.ackId }),
            ...(result.filtered && { filtered: true }),
          });
        } else {
          await respondAfterWait(res, result.wait);
        }
      },
    )
    .post(
      '/entities/changes/subscriptions/:subscriptionId/ack/:ackId',
      async (req, res) => {
        await audited(
          req,
          {
            eventId: 'entity-changes-subscription',
            actionType: 'ack',
            subscriptionId: req.params.subscriptionId,
          },
          async () =>
            entityChanges.ackSubscription({
              subscriptionId: req.params.subscriptionId,
              ackId: req.params.ackId,
              credentials: await httpAuth.credentials(req),
            }),
        );
        res.status(204).end();
      },
    )
    .post(
      '/entities/changes/subscriptions/:subscriptionId/nack/:ackId',
      async (req, res) => {
        await audited(
          req,
          {
            eventId: 'entity-changes-subscription',
            actionType: 'nack',
            subscriptionId: req.params.subscriptionId,
          },
          async () =>
            entityChanges.nackSubscription({
              subscriptionId: req.params.subscriptionId,
              ackId: req.params.ackId,
              credentials: await httpAuth.credentials(req),
            }),
        );
        res.status(204).end();
      },
    )
    .delete(
      '/entities/changes/subscriptions/:subscriptionId',
      async (req, res) => {
        await audited(
          req,
          {
            eventId: 'entity-changes-subscription',
            actionType: 'delete',
            subscriptionId: req.params.subscriptionId,
          },
          async () =>
            entityChanges.deleteSubscription({
              subscriptionId: req.params.subscriptionId,
              credentials: await httpAuth.credentials(req),
            }),
        );
        res.status(204).end();
      },
    );
}

/**
 * Aborts when the client goes away before the response is finished.
 */
function abortOnDisconnect(res: express.Response): AbortSignal {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) {
      controller.abort();
    }
  });
  return controller.signal;
}

/**
 * Sends a 202 right away and ends the body once there may be new data, or the
 * wait times out. The client then reads again.
 */
async function respondAfterWait(
  res: express.Response,
  wait: () => Promise<unknown>,
  body?: object,
) {
  res.status(202);
  if (body) {
    res.setHeader('Content-Type', 'application/json');
  }
  res.flushHeaders();
  await wait();
  res.end(body ? JSON.stringify(body) : undefined);
}

function toResponseSubscription(subscription: EntityChangeSubscription) {
  return {
    subscriptionId: subscription.subscriptionId,
    createdAt: subscription.createdAt.toISOString(),
    lastActiveAt: subscription.activeAt.toISOString(),
    ...(subscription.entityRefs && { entityRefs: subscription.entityRefs }),
  };
}
