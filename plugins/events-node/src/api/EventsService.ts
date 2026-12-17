/*
 * Copyright 2024 The Backstage Authors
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

import { EventParams } from './EventParams';

/**
 * Allows a decoupled and asynchronous communication between components.
 * Components can publish events for a given topic and
 * others can subscribe for future events for topics they are interested in.
 *
 * @public
 */
export interface EventsService {
  /**
   * Publishes an event for the topic.
   *
   * @param params - parameters for the to be published event.
   */
  publish(params: EventParams): Promise<void>;

  /**
   * Subscribes to one or more topics, registering an event handler for them.
   *
   * @param options - event subscription options.
   */
  subscribe(options: EventsServiceSubscribeOptions): Promise<void>;
}

/**
 * @public
 */
export type EventsServiceSubscribeOptions = {
  /**
   * Subscriber ID scoped to the calling plugin. Use the same ID across instances.
   */
  id: string;
  /**
   * How events are delivered to instances of this subscriber.
   * By default, events are distributed across instances ('distributed').
   * Use 'fanout' to deliver each event to every currently subscribed instance.
   */
  delivery?: 'distributed' | 'fanout';
  topics: string[];
  onEvent: EventsServiceEventHandler;
};

/**
 * @public
 */
export type EventsServiceEventHandler = (params: EventParams) => Promise<void>;

/**
 * @public
 */
export const EVENTS_NOTIFY_TIMEOUT_HEADER = 'backstage-events-notify-timeout';
