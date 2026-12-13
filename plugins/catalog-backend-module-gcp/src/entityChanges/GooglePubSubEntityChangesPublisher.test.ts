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

import { mockServices } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { PubSub } from '@google-cloud/pubsub';
import { GooglePubSubEntityChangesPublisher } from './GooglePubSubEntityChangesPublisher';

describe('GooglePubSubEntityChangesPublisher', () => {
  const logger = mockServices.logger.mock();
  const topic = { publishMessage: jest.fn() };
  const pubSub = { topic: jest.fn(() => topic), close: jest.fn() };
  const pubSubFactory = jest.fn(() => pubSub as unknown as PubSub);

  const create = (config: object) =>
    GooglePubSubEntityChangesPublisher.fromConfig({
      config: new ConfigReader({
        catalog: { changes: { googlePubSubPublisher: config } },
      }),
      logger,
      pubSubFactory,
    });

  const signal = new AbortController().signal;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('publishes each batch as one message, and fails the batch if publishing fails', async () => {
    const publisher = create({
      targetTopicName: 'projects/my-project/topics/my-topic',
      messageAttributes: { source: 'backstage', 'source.system': 'catalog' },
    });

    await publisher!.consume({ entityRefs: ['k:ns/a', 'k:ns/b'] }, { signal });
    expect(pubSubFactory).toHaveBeenCalledWith('my-project');
    expect(pubSub.topic).toHaveBeenCalledWith('my-topic');
    expect(topic.publishMessage).toHaveBeenCalledWith({
      json: { entityRefs: ['k:ns/a', 'k:ns/b'] },
      attributes: { source: 'backstage', 'source.system': 'catalog' },
    });

    topic.publishMessage.mockRejectedValueOnce(new Error('unavailable'));
    await expect(
      publisher!.consume({ entityRefs: ['k:ns/c'] }, { signal }),
    ).rejects.toThrow('unavailable');

    await publisher!.close();
    expect(pubSub.close).toHaveBeenCalled();
  });

  it('is only created when configured and enabled, with a valid topic', () => {
    expect(
      GooglePubSubEntityChangesPublisher.fromConfig({
        config: new ConfigReader({}),
        logger,
        pubSubFactory,
      }),
    ).toBeUndefined();
    expect(
      create({
        enabled: false,
        targetTopicName: 'projects/my-project/topics/my-topic',
      }),
    ).toBeUndefined();
    expect(() =>
      create({
        targetTopicName: 'projects/my-project/topics/my-topic',
        messageAttributes: { count: 1 },
      }),
    ).toThrow(/expected an object with string values/);
    expect(() => create({ targetTopicName: 'my-topic' })).toThrow(
      /expected projects\/<project>\/topics\/<topic>/,
    );
    expect(pubSubFactory).not.toHaveBeenCalled();
  });
});
