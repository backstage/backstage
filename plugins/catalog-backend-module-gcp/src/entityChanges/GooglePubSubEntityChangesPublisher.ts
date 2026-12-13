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

import { Config } from '@backstage/config';
import { LoggerService } from '@backstage/backend-plugin-api';
import {
  CatalogEntityChangesBatch,
  CatalogEntityChangesConsumer,
} from '@backstage/plugin-catalog-node/alpha';
import { PubSub } from '@google-cloud/pubsub';

const CONFIG_KEY = 'catalog.changes.googlePubSubPublisher';

/**
 * Publishes catalog entity changes to a Google Pub/Sub topic.
 *
 * @remarks
 *
 * Each batch becomes one message with the JSON payload
 * `{ "entityRefs": [...] }`. A batch counts as consumed only once Pub/Sub has
 * accepted its message, so no change is lost if publishing fails.
 */
export class GooglePubSubEntityChangesPublisher
  implements CatalogEntityChangesConsumer
{
  readonly id = 'google-pubsub-entity-changes-publisher';
  readonly #pubSub: PubSub;
  readonly #topicName: string;
  readonly #attributes: Record<string, string>;
  readonly #logger: LoggerService;

  /**
   * Creates the publisher if it's configured and enabled.
   */
  static fromConfig(options: {
    config: Config;
    logger: LoggerService;
    pubSubFactory?: (projectId: string) => PubSub;
  }): GooglePubSubEntityChangesPublisher | undefined {
    const config = options.config.getOptionalConfig(CONFIG_KEY);
    if (!config || config.getOptionalBoolean('enabled') === false) {
      return undefined;
    }

    const topicName = config.getString('targetTopicName');
    const match = topicName.match(/^projects\/([^/]+)\/topics\/([^/]+)$/);
    if (!match) {
      throw new Error(
        `Invalid ${CONFIG_KEY}.targetTopicName '${topicName}', expected projects/<project>/topics/<topic>`,
      );
    }

    // Read as a whole, since attribute names can contain dots
    const attributes = config.getOptional('messageAttributes') ?? {};
    if (
      typeof attributes !== 'object' ||
      Array.isArray(attributes) ||
      Object.values(attributes).some(value => typeof value !== 'string')
    ) {
      throw new Error(
        `Invalid ${CONFIG_KEY}.messageAttributes, expected an object with string values`,
      );
    }

    const pubSubFactory =
      options.pubSubFactory ??
      ((projectId: string) => new PubSub({ projectId }));
    return new GooglePubSubEntityChangesPublisher({
      pubSub: pubSubFactory(match[1]),
      topicName: match[2],
      attributes: attributes as Record<string, string>,
      logger: options.logger,
    });
  }

  private constructor(options: {
    pubSub: PubSub;
    topicName: string;
    attributes: Record<string, string>;
    logger: LoggerService;
  }) {
    this.#pubSub = options.pubSub;
    this.#topicName = options.topicName;
    this.#attributes = options.attributes;
    this.#logger = options.logger;
  }

  async consume(
    batch: CatalogEntityChangesBatch,
    options: { signal: AbortSignal },
  ): Promise<void> {
    options.signal.throwIfAborted();
    await this.#pubSub.topic(this.#topicName).publishMessage({
      json: { entityRefs: batch.entityRefs },
      attributes: this.#attributes,
    });
    this.#logger.debug(
      `Published ${
        batch.entityRefs.length
      } entity changes to Google Pub/Sub topic ${this.#topicName}`,
    );
  }

  async close(): Promise<void> {
    await this.#pubSub.close();
  }
}
