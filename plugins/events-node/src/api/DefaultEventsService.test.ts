/*
 * Copyright 2022 The Backstage Authors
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

import { DefaultEventsService } from './DefaultEventsService';
import { EventParams } from './EventParams';
import { EVENTS_NOTIFY_TIMEOUT_HEADER } from './EventsService';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';

describe('DefaultEventsService', () => {
  it('passes events to interested subscribers', async () => {
    const logger = mockServices.logger.mock();
    const events = DefaultEventsService.create({ logger });
    const eventsSubscriber1: EventParams[] = [];
    const eventsSubscriber2: EventParams[] = [];

    await events.subscribe({
      id: 'subscriber1',
      topics: ['topicA', 'topicB'],
      onEvent: async event => {
        eventsSubscriber1.push(event);
      },
    });
    await events.subscribe({
      id: 'subscriber2',
      topics: ['topicB', 'topicC'],
      onEvent: async event => {
        eventsSubscriber2.push(event);
      },
    });
    await events.publish({
      topic: 'topicA',
      eventPayload: { test: 'topicA' },
    });
    await events.publish({
      topic: 'topicB',
      eventPayload: { test: 'topicB' },
    });
    await events.publish({
      topic: 'topicC',
      eventPayload: { test: 'topicC' },
    });
    await events.publish({
      topic: 'topicD',
      eventPayload: { test: 'topicD' },
    });

    expect(eventsSubscriber1).toEqual([
      { topic: 'topicA', eventPayload: { test: 'topicA' } },
      { topic: 'topicB', eventPayload: { test: 'topicB' } },
    ]);
    expect(eventsSubscriber2).toEqual([
      { topic: 'topicB', eventPayload: { test: 'topicB' } },
      { topic: 'topicC', eventPayload: { test: 'topicC' } },
    ]);
  });

  it('logs errors from subscribers', async () => {
    const topic = 'testTopic';

    const logger = mockServices.logger.mock();
    const warnSpy = jest.spyOn(logger, 'warn');
    const events = DefaultEventsService.create({ logger });

    await events.subscribe({
      id: 'subscriber1',
      topics: [topic],
      onEvent: event => {
        throw new Error(`NOPE ${event.eventPayload}`);
      },
    });
    await events.publish({ topic, eventPayload: '1' });

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      'Subscriber "subscriber1" failed to process event for topic "testTopic"',
      new Error('NOPE 1'),
    );

    await events.subscribe({
      id: 'subscriber2',
      topics: [topic],
      onEvent: event => {
        throw new Error(`NOPE ${event.eventPayload}`);
      },
    });
    await events.publish({ topic, eventPayload: '2' });

    // With two subscribers we should not halt on the first error but call all subscribers
    expect(warnSpy).toHaveBeenCalledTimes(3);
    expect(warnSpy).toHaveBeenCalledWith(
      'Subscriber "subscriber1" failed to process event for topic "testTopic"',
      new Error('NOPE 2'),
    );
    expect(warnSpy).toHaveBeenCalledWith(
      'Subscriber "subscriber2" failed to process event for topic "testTopic"',
      new Error('NOPE 2'),
    );
  });

  describe('with event bus', () => {
    const mswServer = setupServer();
    registerMswTestHooks(mswServer);

    it('falls back to local events if no token can be issued for the events backend', async () => {
      const logger = mockServices.logger.mock();
      const auth = mockServices.auth();
      jest
        .spyOn(auth, 'getPluginRequestToken')
        .mockRejectedValue(new Error('Unable to generate legacy token'));
      const fetchSpy = jest.fn();
      mswServer.events.on('request:start', fetchSpy);
      const service = DefaultEventsService.create({ logger }).forPlugin('a', {
        auth,
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });

      const received = new Array<EventParams>();
      await service.subscribe({
        id: 'tester',
        topics: ['test'],
        async onEvent(event) {
          received.push(event);
        },
      });
      await service.publish({ topic: 'test', eventPayload: { foo: 'bar' } });
      await service.publish({ topic: 'test', eventPayload: { foo: 'baz' } });

      expect(received).toEqual([
        { topic: 'test', eventPayload: { foo: 'bar' } },
        { topic: 'test', eventPayload: { foo: 'baz' } },
      ]);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
        onBehalfOf: await auth.getOwnServiceCredentials(),
        targetPluginId: 'events',
      });
      expect(logger.warn).toHaveBeenCalledWith(
        'The events backend is not available and neither is legacy auth. Future events will not be persisted.',
      );

      mswServer.events.removeListener('request:start', fetchSpy);
      await (service as any).shutdown();
    });

    it('requires an explicit instance ID only for fan-out over the event bus', async () => {
      const logger = mockServices.logger.mock();
      const events = DefaultEventsService.create({ logger });
      const service = events.forPlugin('a', {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });
      const subscription = {
        id: 'tester',
        instances: 'all' as const,
        topics: ['test'],
        onEvent: jest.fn(),
      };

      await expect(service.subscribe(subscription)).rejects.toThrow(
        'instanceId',
      );
      await events.forPlugin('a').subscribe(subscription);
      await events.publish({ topic: 'test', eventPayload: {} });
      expect(subscription.onEvent).toHaveBeenCalledTimes(1);
    });

    it.each([
      { instances: undefined, id: 'a.tester' },
      { instances: 'one' as const, id: 'a.tester' },
      { instances: 'all' as const, id: 'a.tester.instance-1' },
    ])('uses $id for $instances', async ({ instances, id }) => {
      const logger = mockServices.logger.mock();
      const events = DefaultEventsService.create({
        logger,
        instanceId: 'instance-1',
      });
      const dependencies = {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      };
      const service = events.forPlugin('a', dependencies);
      const publisher = events.forPlugin('b', dependencies);

      let published: unknown;
      mswServer.use(
        http.post(
          'http://localhost:0/api/events/bus/v1/events',
          async ({ request }) => {
            published = await request.json();
            return new HttpResponse(null, { status: 200 });
          },
        ),
        http.put(
          `http://localhost:0/api/events/bus/v1/subscriptions/${id}`,
          () => new HttpResponse(null, { status: 200 }),
        ),
        http.get(
          `http://localhost:0/api/events/bus/v1/subscriptions/${id}/events`,
          () =>
            HttpResponse.json(
              {
                events: [{ topic: 'test', payload: { foo: 'bar' } }],
              },
              { status: 200 },
            ),
        ),
      );

      const event = await new Promise(resolve => {
        service.subscribe({
          id: 'tester',
          instances,
          topics: ['test'],
          async onEvent(newEvent) {
            resolve(newEvent);
          },
        });
      });

      expect(event).toEqual({ topic: 'test', eventPayload: { foo: 'bar' } });

      // The bus must skip the same subscription that received the event locally.
      await publisher.publish({ topic: 'test', eventPayload: {} });
      expect(published).toMatchObject({ notifiedSubscribers: [id] });

      // Internal call to clean up subscriptions
      await (service as any).shutdown();
    });

    it('should wait an poll on timeout', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultEventsService.create({ logger }).forPlugin('a', {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });

      let callCount = 0;

      let blockingController: ReadableStreamDefaultController;
      const blockingStream = new ReadableStream({
        start(controller) {
          // TODO(freben): msw 3 only sends the response headers once the body has
          // data, so this empty chunk makes the 202 arrive right away. Remove it
          // once msw sends headers for streamed bodies up front again.
          controller.enqueue(new Uint8Array(0));
          blockingController = controller;
        },
      });

      mswServer.use(
        http.put(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester',
          () => new HttpResponse(null, { status: 200 }),
        ),
        // The first and third calls result in a blocking 202 that is resolved after 100ms
        // The second and fourth calls result in a 200 with an event
        // The fifth call blocks until the end of the test
        // No more than 5 calls should be made
        http.get(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester/events',
          () => {
            callCount += 1;
            if (callCount === 1 || callCount === 3) {
              return new HttpResponse(
                new ReadableStream({
                  start(controller) {
                    // TODO(freben): msw 3 only sends the response headers once the body has
                    // data, so this empty chunk makes the 202 arrive right away. Remove it
                    // once msw sends headers for streamed bodies up front again.
                    controller.enqueue(new Uint8Array(0));
                    setTimeout(() => controller.close(), 100);
                  },
                }),
                { status: 202 },
              );
            } else if (callCount === 2 || callCount === 4) {
              return HttpResponse.json(
                {
                  events: [{ topic: 'test', payload: { callCount } }],
                },
                { status: 200 },
              );
            } else if (callCount === 5) {
              return new HttpResponse(blockingStream, { status: 202 });
            }
            throw new Error(`events endpoint called too many times`);
          },
        ),
      );

      const event = await new Promise(resolve => {
        const events = new Array<EventParams>();
        service.subscribe({
          id: 'tester',
          topics: ['test'],
          async onEvent(newEvent) {
            events.push(newEvent);
            if (events.length === 2) {
              resolve(events);
            }
          },
        });
      });

      expect(event).toEqual([
        { topic: 'test', eventPayload: { callCount: 2 } },
        { topic: 'test', eventPayload: { callCount: 4 } },
      ]);

      // Wait to make sure no additional calls happen
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(callCount).toBe(5);

      // Internal call to clean up subscriptions
      await (service as any).shutdown();

      // Close the stream for the 5th call so that we don't leave the request hanging
      blockingController!.close();
    });

    it('should timeout polling if the response has a timeout header', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultEventsService.create({ logger }).forPlugin('a', {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });

      let callCount = 0;

      let blockingController: ReadableStreamDefaultController;
      const blockingStream = new ReadableStream({
        start(controller) {
          // TODO(freben): msw 3 only sends the response headers once the body has
          // data, so this empty chunk makes the 202 arrive right away. Remove it
          // once msw sends headers for streamed bodies up front again.
          controller.enqueue(new Uint8Array(0));
          blockingController = controller;
        },
      });

      mswServer.use(
        http.put(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester',
          () => new HttpResponse(null, { status: 200 }),
        ),
        // The first and third calls result in a blocking 202 that is resolved after 100ms
        // The second and fourth calls result in a 200 with an event
        // The fifth call blocks until the end of the test
        // No more than 5 calls should be made
        http.get(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester/events',
          () => {
            callCount += 1;
            if (callCount === 1 || callCount === 3) {
              return new HttpResponse(
                new ReadableStream({
                  start(controller) {
                    // TODO(freben): msw 3 only sends the response headers once the body has
                    // data, so this empty chunk makes the 202 arrive right away. Remove it
                    // once msw sends headers for streamed bodies up front again.
                    controller.enqueue(new Uint8Array(0));
                    setTimeout(() => controller.close(), 100);
                  },
                }),
                { status: 202 },
              );
            } else if (callCount === 2 || callCount === 4) {
              return HttpResponse.json(
                {
                  events: [{ topic: 'test', payload: { callCount } }],
                },
                { status: 200 },
              );
            } else if (callCount === 5) {
              // 5th call has a timeout header so polling should proceed to the next call
              return new HttpResponse(blockingStream, {
                status: 202,
                headers: { [EVENTS_NOTIFY_TIMEOUT_HEADER]: '100' },
              });
            } else if (callCount === 6) {
              return new HttpResponse(blockingStream, { status: 202 });
            }
            throw new Error(`events endpoint called too many times`);
          },
        ),
      );

      const event = await new Promise(resolve => {
        const events = new Array<EventParams>();
        service.subscribe({
          id: 'tester',
          topics: ['test'],
          async onEvent(newEvent) {
            events.push(newEvent);
            if (events.length === 2) {
              resolve(events);
            }
          },
        });
      });

      expect(event).toEqual([
        { topic: 'test', eventPayload: { callCount: 2 } },
        { topic: 'test', eventPayload: { callCount: 4 } },
      ]);

      // Wait to allow timeout to trigger and make sure no additional calls happen
      await new Promise(resolve => setTimeout(resolve, 2000));

      expect(callCount).toBe(6);

      // Internal call to clean up subscriptions
      await (service as any).shutdown();

      // Close the stream for the 5th call so that we don't leave the request hanging
      blockingController!.close();
    });

    it('should not read events from bus if disabled', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultEventsService.create({
        logger,
        useEventBus: 'never',
      }).forPlugin('a', {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });

      let calledApi = false;
      mswServer.use(
        http.put(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester',
          () => {
            calledApi = true;
            return new HttpResponse(null, { status: 200 });
          },
        ),
      );

      await service.subscribe({
        id: 'tester',
        topics: ['test'],
        async onEvent() {
          expect('not').toBe('reached');
        },
      });

      // Internal call to clean up subscriptions, and wait for the API call
      await (service as any).shutdown();

      expect(calledApi).toBe(false);
    });

    it('should deactivate event bus on 404', async () => {
      expect.assertions(1);

      const logger = mockServices.logger.mock();
      const service = DefaultEventsService.create({ logger }).forPlugin('a', {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });

      mswServer.use(
        http.put(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester',
          () => new HttpResponse(null, { status: 404 }),
        ),
      );

      service.subscribe({
        id: 'tester',
        topics: ['test'],
        async onEvent() {
          expect('not').toBe('reached');
        },
      });

      const msg = await new Promise(resolve => {
        logger.warn.mockImplementationOnce(resolve);
      });

      expect(msg).toMatch(/Event subscribe request failed with status 404/);

      // Internal call to clean up subscriptions
      await (service as any).shutdown();
    });

    it('should not deactivate event bus if configured to always be used', async () => {
      expect.assertions(1);

      const logger = mockServices.logger.mock();
      const service = DefaultEventsService.create({
        logger,
        useEventBus: 'always',
      }).forPlugin('a', {
        auth: mockServices.auth(),
        logger,
        discovery: mockServices.discovery(),
        lifecycle: mockServices.lifecycle.mock(),
      });

      mswServer.use(
        http.put(
          'http://localhost:0/api/events/bus/v1/subscriptions/a.tester',
          () => new HttpResponse(null, { status: 404 }),
        ),
      );

      service.subscribe({
        id: 'tester',
        topics: ['test'],
        async onEvent() {
          expect('not').toBe('reached');
        },
      });

      const msg = await new Promise(resolve => {
        logger.warn.mockImplementationOnce(resolve);
      });

      expect(msg).toMatch(
        'Poll failed for subscription "a.tester", retrying in 1000ms',
      );

      // Internal call to clean up subscriptions
      await (service as any).shutdown();
    });
  });
});
