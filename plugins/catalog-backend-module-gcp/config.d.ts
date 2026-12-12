/*
 * Copyright 2023 The Backstage Authors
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

import { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';

export interface Config {
  catalog?: {
    /**
     * Publishers of catalog entity changes.
     */
    changes?: {
      /**
       * Publishes catalog entity changes to a Google Pub/Sub topic.
       *
       * @remarks
       *
       * Each message has the JSON payload `{ "entityRefs": [...] }`, listing
       * the refs of entities that were created, updated or deleted.
       */
      googlePubSubPublisher?: {
        /**
         * Whether to publish changes.
         *
         * @defaultValue true
         */
        enabled?: boolean;
        /**
         * The fully qualified name of the target topic, in the form
         * `projects/<project>/topics/<topic>`.
         */
        targetTopicName: string;
        /**
         * Attributes to add to every message.
         */
        messageAttributes?: { [name: string]: string };
      };
    };
    /**
     * List of provider-specific options and attributes
     */
    providers?: {
      /**
       * GCPCatalogModuleConfig configuration
       */
      gcp?: {
        /**
         * Config for GKE clusters
         */
        gke?: {
          /**
           * Locations to list clusters from
           */
          parents: string[];
          /**
           * (Optional) TaskScheduleDefinition for the refresh.
           */
          schedule: SchedulerServiceTaskScheduleDefinitionConfig;
          /**
           * (Optional) Google Service Account credentials for authentication
           * JSON string containing the service account key
           * @visibility secret
           */
          googleServiceAccountCredentials?: string;
          /**
           * (Optional) Authentication provider to use for Kubernetes clusters
           * Defaults to 'google' for backward compatibility
           */
          authProvider?: string;
          /**
           * (Optional) Owner of the discovered clusters
           * Defaults to 'unknown' if not specified
           */
          owner?: string;
        };
      };
    };
  };
}
