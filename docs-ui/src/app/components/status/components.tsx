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

'use client';

import { Status } from '../../../../../packages/ui-devx/src/components/Status/Status';
import { Flex } from '../../../../../packages/ui/src/components/Flex/Flex';

export const Default = () => (
  <Flex direction="column">
    <Status status="success">Healthy</Status>
    <Status status="warning">Degraded</Status>
    <Status status="danger">Unhealthy</Status>
    <Status status="pending">Queued</Status>
    <Status status="running">Deploying</Status>
    <Status status="aborted">Cancelled</Status>
  </Flex>
);

export const IconOnly = () => (
  <Status status="running" aria-label="Deploying" />
);
